"""create auth identities

Revision ID: v2_003_auth_identities
Revises: v2_002_supplier_status
Create Date: 2026-02-28 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'v2_003_auth_identities'
down_revision = 'v2_002_supplier_status'
branch_labels = None
depends_on = None

def upgrade():
    # 1. Create the auth_identities table
    op.create_table(
        'auth_identities',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tenant_id', sa.String(length=50), server_default='graminhub', nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('identity_type', sa.String(length=20), nullable=False),  # e.g., 'phone', 'email'
        sa.Column('identity_value', sa.String(length=100), nullable=False), # e.g., '+919000000000'
        sa.Column('is_verified', sa.Boolean(), server_default='false', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # 2. Indexes and Unique Constraints to prevent duplicate phone numbers per tenant
    op.create_index(op.f('ix_auth_identities_tenant_id'), 'auth_identities', ['tenant_id'], unique=False)
    op.create_index(op.f('ix_auth_identities_identity_value'), 'auth_identities', ['identity_value'], unique=False)
    op.create_unique_constraint('uq_auth_identity_tenant_type_value', 'auth_identities', ['tenant_id', 'identity_type', 'identity_value'])

    # 3. Migrate existing users safely
    op.execute("""
        INSERT INTO auth_identities (tenant_id, user_id, identity_type, identity_value, is_verified)
        SELECT 'graminhub', id, 'phone', phone, true
        FROM users
        WHERE phone IS NOT NULL AND phone != '';
    """)

def downgrade():
    op.drop_table('auth_identities')
