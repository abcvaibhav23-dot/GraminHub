"""convert supplier boolean status to v2 enum

Revision ID: v2_002_supplier_status
Revises: v2_001_booking_status
Create Date: 2026-02-28 11:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'v2_002_supplier_status'
down_revision = 'v2_001_booking_status'
branch_labels = None
depends_on = None

def upgrade():
    # 1. Define and create the native Postgres ENUM type
    supplier_state_enum = postgresql.ENUM(
        'REGISTERED', 'UNDER_REVIEW', 'VERIFIED', 'SUSPENDED',
        name='supplierstate',
        create_type=False
    )
    supplier_state_enum.create(op.get_bind(), checkfirst=True)

    # 2. Add the new state column (nullable temporarily for safe data transfer)
    op.add_column('suppliers', sa.Column('verification_status', supplier_state_enum, nullable=True))

    # 3. Map the legacy boolean combinations into the new ENUM
    op.execute("""
        UPDATE suppliers
        SET verification_status = (
            CASE
                WHEN blocked = true THEN 'SUSPENDED'::supplierstate
                WHEN approved = true AND blocked = false THEN 'VERIFIED'::supplierstate
                WHEN approved = false AND blocked = false THEN 'UNDER_REVIEW'::supplierstate
                ELSE 'REGISTERED'::supplierstate
            END
        )
    """)

    # 4. Enforce NOT NULL while preserving legacy boolean columns for v1/v2 compatibility.
    op.alter_column('suppliers', 'verification_status', nullable=False)

def downgrade():
    # 1. Re-add the boolean columns
    op.add_column('suppliers', sa.Column('approved', sa.Boolean(), server_default='false'))
    op.add_column('suppliers', sa.Column('blocked', sa.Boolean(), server_default='false'))

    # 2. Reverse the mapping
    op.execute("UPDATE suppliers SET approved = (verification_status = 'VERIFIED')")
    op.execute("UPDATE suppliers SET blocked = (verification_status = 'SUSPENDED')")

    # 3. Drop the v2 enum column and type
    op.drop_column('suppliers', 'verification_status')
    op.execute("DROP TYPE supplierstate")