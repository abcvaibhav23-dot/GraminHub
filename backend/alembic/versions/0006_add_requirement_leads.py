"""Add requirement_leads table.

Revision ID: 0006_add_requirement_leads
Revises: 0005_add_user_contact_restrictions
Create Date: 2026-04-26
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0006_add_requirement_leads"
down_revision = "0005_add_user_contact_restrictions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "requirement_leads",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("category_id", sa.Integer(), sa.ForeignKey("categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("requirement_text", sa.String(length=500), nullable=False),
        sa.Column("location", sa.String(length=120), nullable=True),
        sa.Column("contact_opt_in", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("allow_call", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("allow_whatsapp", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("contact_name", sa.String(length=120), nullable=True),
        sa.Column("contact_phone", sa.String(length=30), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="open"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_requirement_leads_status_created", "requirement_leads", ["status", "created_at"])
    op.create_index("ix_requirement_leads_category_id", "requirement_leads", ["category_id"])
    op.create_index("ix_requirement_leads_contact_phone", "requirement_leads", ["contact_phone"])
    op.create_index("ix_requirement_leads_user_id", "requirement_leads", ["user_id"])
    op.alter_column("requirement_leads", "contact_opt_in", server_default=None)
    op.alter_column("requirement_leads", "allow_call", server_default=None)
    op.alter_column("requirement_leads", "allow_whatsapp", server_default=None)
    op.alter_column("requirement_leads", "status", server_default=None)


def downgrade() -> None:
    op.drop_index("ix_requirement_leads_user_id", table_name="requirement_leads")
    op.drop_index("ix_requirement_leads_contact_phone", table_name="requirement_leads")
    op.drop_index("ix_requirement_leads_category_id", table_name="requirement_leads")
    op.drop_index("ix_requirement_leads_status_created", table_name="requirement_leads")
    op.drop_table("requirement_leads")
