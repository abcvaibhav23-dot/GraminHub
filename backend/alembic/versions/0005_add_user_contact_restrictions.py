"""Add per-user contact restrictions.

Revision ID: 0005_add_user_contact_restrictions
Revises: 0004_add_supplier_contact_overrides
Create Date: 2026-04-26
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0005_add_user_contact_restrictions"
down_revision = "0004_add_supplier_contact_overrides"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("contact_call_disabled", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.add_column(
        "users",
        sa.Column("contact_whatsapp_disabled", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.alter_column("users", "contact_call_disabled", server_default=None)
    op.alter_column("users", "contact_whatsapp_disabled", server_default=None)


def downgrade() -> None:
    op.drop_column("users", "contact_whatsapp_disabled")
    op.drop_column("users", "contact_call_disabled")
