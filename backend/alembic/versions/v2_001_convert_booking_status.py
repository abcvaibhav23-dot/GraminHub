"""convert booking status to v2 enum

Revision ID: v2_001_booking_status
Revises: <add_your_previous_revision_id_here>
Create Date: 2026-02-28 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'v2_001_booking_status'
down_revision = '0007_make_call_logs_user_id_nullable'
branch_labels = None
depends_on = None

def upgrade():
    # 1. Define and create the native Postgres ENUM type
    booking_state_enum = postgresql.ENUM(
        'CREATED', 'PENDING_SUPPLIER_APPROVAL', 'ACCEPTED', 'COMPLETED', 'CANCELLED',
        name='bookingstate',
        create_type=False
    )
    booking_state_enum.create(op.get_bind(), checkfirst=True)

    # 2. Alter the column and map legacy strings to the new Enum in one atomic step
    op.execute("""
        ALTER TABLE bookings
        ALTER COLUMN status TYPE bookingstate
        USING (
            CASE
                WHEN status ILIKE 'pending' THEN 'PENDING_SUPPLIER_APPROVAL'::bookingstate
                WHEN status ILIKE 'confirmed' OR status ILIKE 'accepted' THEN 'ACCEPTED'::bookingstate
                WHEN status ILIKE 'completed' THEN 'COMPLETED'::bookingstate
                WHEN status ILIKE 'cancelled' THEN 'CANCELLED'::bookingstate
                ELSE 'CREATED'::bookingstate
            END
        )
    """)

def downgrade():
    # 1. Revert the column back to a standard string
    op.execute("ALTER TABLE bookings ALTER COLUMN status TYPE VARCHAR(30) USING status::text")

    # 2. Drop the custom Postgres ENUM type
    op.execute("DROP TYPE bookingstate")
