"""Allow guest call logs by making user_id nullable.

Revision ID: 0007_make_call_logs_user_id_nullable
Revises: 0006_add_requirement_leads
Create Date: 2026-04-26
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0007_make_call_logs_user_id_nullable"
down_revision = "0006_add_requirement_leads"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("call_logs", "user_id", existing_type=sa.Integer(), nullable=True)


def downgrade() -> None:
    op.alter_column("call_logs", "user_id", existing_type=sa.Integer(), nullable=False)
