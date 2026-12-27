"""create otp challenges

Revision ID: v2_004_otp_challenges
Revises: v2_003_auth_identities
Create Date: 2026-02-28 13:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = 'v2_004_otp_challenges'
down_revision = 'v2_003_auth_identities'
branch_labels = None
depends_on = None

def upgrade():
    # Create native Postgres ENUM
    otp_state_enum = postgresql.ENUM('PENDING', 'VERIFIED', 'EXPIRED', 'FAILED', name='otpstate', create_type=False)
    otp_state_enum.create(op.get_bind(), checkfirst=True)

    op.create_table(
        'otp_challenges',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tenant_id', sa.String(length=50), server_default='graminhub', nullable=False),
        sa.Column('identity_type', sa.String(length=20), nullable=False),
        sa.Column('identity_value', sa.String(length=100), nullable=False),
        sa.Column('otp_hash', sa.String(length=255), nullable=False),
        sa.Column('attempts', sa.Integer(), server_default='0', nullable=False),
        sa.Column('max_attempts', sa.Integer(), server_default='3', nullable=False),
        sa.Column('status', otp_state_enum, server_default='PENDING', nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_otp_challenges_tenant_id'), 'otp_challenges', ['tenant_id'], unique=False)
    op.create_index(op.f('ix_otp_challenges_identity_value'), 'otp_challenges', ['identity_value'], unique=False)

def downgrade():
    op.drop_table('otp_challenges')
    op.execute("DROP TYPE otpstate")