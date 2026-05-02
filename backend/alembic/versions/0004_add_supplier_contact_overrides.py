"""Add per-supplier contact override columns.

Revision ID: 0004_add_supplier_contact_overrides
Revises: 0003_add_str_value_to_site_settings
Create Date: 2026-04-26
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0004_add_supplier_contact_overrides"
down_revision = "0003_add_str_value_to_site_settings"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("suppliers", sa.Column("phone_visible_override", sa.Boolean(), nullable=True))
    op.add_column("suppliers", sa.Column("call_enabled_override", sa.Boolean(), nullable=True))
    op.add_column("suppliers", sa.Column("whatsapp_enabled_override", sa.Boolean(), nullable=True))


def downgrade() -> None:
    op.drop_column("suppliers", "whatsapp_enabled_override")
    op.drop_column("suppliers", "call_enabled_override")
    op.drop_column("suppliers", "phone_visible_override")

