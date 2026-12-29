"""Buyer requirement leads (optional opt-in for supplier contact)."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.config import Base


class RequirementLead(Base):
    __tablename__ = "requirement_leads"
    __table_args__ = (
        Index("ix_requirement_leads_status_created", "status", "created_at"),
        Index("ix_requirement_leads_category_id", "category_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    category_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    requirement_text: Mapped[str] = mapped_column(String(500), nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)

    contact_opt_in: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    allow_call: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    allow_whatsapp: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    contact_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    contact_phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True, index=True)

    status: Mapped[str] = mapped_column(String(20), nullable=False, default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User")
    category = relationship("Category")
