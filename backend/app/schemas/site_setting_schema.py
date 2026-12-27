"""Site settings schemas."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict


class SiteSettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    show_supplier_phone: bool
    enable_supplier_call: bool
    enable_supplier_whatsapp: bool
    public_support_email: Optional[str] = None
    public_support_phone: Optional[str] = None
    public_support_whatsapp: Optional[str] = None


class SiteSettingsUpdate(BaseModel):
    show_supplier_phone: Optional[bool] = None
    enable_supplier_call: Optional[bool] = None
    enable_supplier_whatsapp: Optional[bool] = None
    public_support_email: Optional[str] = None
    public_support_phone: Optional[str] = None
    public_support_whatsapp: Optional[str] = None
