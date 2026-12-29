"""Buyer requirement lead schemas."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class RequirementLeadCreate(BaseModel):
    category_id: Optional[int] = None
    requirement_text: str = Field(min_length=3, max_length=500)
    location: Optional[str] = Field(default=None, max_length=120)
    contact_opt_in: bool = False
    allow_call: bool = True
    allow_whatsapp: bool = True
    contact_name: Optional[str] = Field(default=None, max_length=120)
    contact_phone: Optional[str] = Field(default=None, max_length=30)


class GuestRequirementLeadCreate(BaseModel):
    category_id: Optional[int] = None
    requirement_text: str = Field(min_length=3, max_length=500)
    location: Optional[str] = Field(default=None, max_length=120)
    contact_opt_in: bool = False
    allow_call: bool = True
    allow_whatsapp: bool = True
    guest_name: str = Field(min_length=2, max_length=120)
    guest_phone: Optional[str] = Field(default=None, min_length=7, max_length=30)

    @model_validator(mode="after")
    def require_phone_for_contact_opt_in(self) -> "GuestRequirementLeadCreate":
        if self.contact_opt_in and not self.guest_phone:
            raise ValueError("guest_phone is required when contact_opt_in is enabled")
        return self


class RequirementLeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: Optional[int] = None
    requirement_text: str
    location: Optional[str] = None
    contact_opt_in: bool
    allow_call: bool
    allow_whatsapp: bool
    contact_name: Optional[str] = None
    contact_phone: Optional[str] = None
    status: str
    created_at: datetime
