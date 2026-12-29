"""Site settings service layer."""
from __future__ import annotations

from datetime import datetime
from urllib.parse import quote

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.site_setting import SiteSetting


SUPPLIER_WHATSAPP_REGISTER_MESSAGE = (
    "नमस्ते GraminHub टीम,\n\n"
    "मुझे अपनी दुकान GraminHub पर जोड़नी है।\n\n"
    "दुकान का नाम:\n"
    "गांव:\n"
    "क्या सामान/सेवाएं उपलब्ध हैं:\n\n"
    "कृपया मेरी दुकान जोड़ने में मदद करें।"
)


def normalize_whatsapp_phone(phone: str) -> str:
    digits = "".join(ch for ch in (phone or "") if ch.isdigit())
    if len(digits) == 10:
        return f"91{digits}"
    return digits


def build_supplier_whatsapp_register_url(phone: str, message: str = SUPPLIER_WHATSAPP_REGISTER_MESSAGE) -> str:
    digits = normalize_whatsapp_phone(phone)
    if len(digits) < 10 or len(digits) > 15:
        return ""
    return f"https://wa.me/{digits}?text={quote(message, safe='')}"


DEFAULT_BOOL: dict[str, bool] = {
    "show_supplier_phone": True,
    "enable_supplier_call": True,
    "enable_supplier_whatsapp": True,
}

DEFAULT_STR: dict[str, str] = {
    "public_support_email": settings.PUBLIC_SUPPORT_EMAIL,
    "public_support_phone": settings.PUBLIC_SUPPORT_PHONE,
    "public_support_whatsapp": settings.PUBLIC_SUPPORT_WHATSAPP,
}


def seed_site_settings(db: Session) -> None:
    now = datetime.utcnow()
    for key, value in DEFAULT_BOOL.items():
        exists = db.query(SiteSetting).filter(SiteSetting.key == key).first()
        if exists:
            continue
        db.add(SiteSetting(key=key, bool_value=bool(value), updated_at=now))

    for key, value in DEFAULT_STR.items():
        exists = db.query(SiteSetting).filter(SiteSetting.key == key).first()
        if exists:
            if key in DEFAULT_STR and exists.str_value is None:
                exists.str_value = str(value).strip()
                exists.updated_at = now
            continue
        db.add(SiteSetting(key=key, bool_value=True, str_value=str(value).strip(), updated_at=now))
    db.commit()


def get_site_settings(db: Session) -> dict[str, object]:
    rows = db.query(SiteSetting).all()
    out: dict[str, object] = {**DEFAULT_BOOL, **DEFAULT_STR}
    for row in rows:
        if row.key in DEFAULT_BOOL:
            out[row.key] = bool(row.bool_value)
        elif row.key in DEFAULT_STR:
            out[row.key] = (DEFAULT_STR[row.key] if row.str_value is None else row.str_value).strip()
    return out


def update_site_settings(db: Session, updates: dict[str, object]) -> dict[str, object]:
    now = datetime.utcnow()
    for key, value in updates.items():
        if key not in DEFAULT_BOOL and key not in DEFAULT_STR:
            continue
        row = db.query(SiteSetting).filter(SiteSetting.key == key).first()
        if not row:
            row = SiteSetting(key=key, bool_value=True, updated_at=now)
            db.add(row)
        if key in DEFAULT_BOOL:
            row.bool_value = bool(value)
        if key in DEFAULT_STR:
            row.str_value = str(value).strip()
        row.updated_at = now
    db.commit()
    return get_site_settings(db)
