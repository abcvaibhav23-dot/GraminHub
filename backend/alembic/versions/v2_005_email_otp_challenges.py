"""create email otp challenges

Revision ID: v2_005_email_otp_challenges
Revises: v2_004_otp_challenges
Create Date: 2026-12-28

"""
from alembic import op
import sqlalchemy as sa


revision = "v2_005_email_otp_challenges"
down_revision = "v2_004_otp_challenges"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "email_otp_challenges",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("code_hash", sa.String(length=128), nullable=False),
        sa.Column("nonce", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("max_attempts", sa.Integer(), nullable=False),
        sa.Column("attempt_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("last_attempt_at", sa.DateTime(), nullable=True),
        sa.Column("consumed_at", sa.DateTime(), nullable=True),
        sa.Column("requested_ip", sa.String(length=64), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_email_otp_challenges_id", "email_otp_challenges", ["id"], unique=False)
    op.create_index("ix_email_otp_challenges_email", "email_otp_challenges", ["email"], unique=False)
    op.create_index("ix_email_otp_challenges_role", "email_otp_challenges", ["role"], unique=False)
    op.create_index(
        "ix_email_otp_challenges_email_role",
        "email_otp_challenges",
        ["email", "role"],
        unique=False,
    )
    op.create_index(
        "ix_email_otp_challenges_expires_at",
        "email_otp_challenges",
        ["expires_at"],
        unique=False,
    )
    op.create_index(
        "ix_email_otp_challenges_consumed_at",
        "email_otp_challenges",
        ["consumed_at"],
        unique=False,
    )


def downgrade():
    op.drop_table("email_otp_challenges")
