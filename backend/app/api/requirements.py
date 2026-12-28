"""Buyer requirement leads (optional opt-in)."""
from __future__ import annotations

import time
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import get_db
from app.core.security import get_current_user, require_roles
from app.models.category import Category
from app.models.requirement import RequirementLead
from app.models.supplier import Supplier
from app.models.user import User
from app.schemas.requirement_schema import (
    GuestRequirementLeadCreate,
    RequirementLeadCreate,
    RequirementLeadOut,
)
from app.services.site_setting_service import get_site_settings, seed_site_settings
from app.services.user_service import normalize_phone


router = APIRouter(prefix="/api/requirements", tags=["requirements"])

guest_requirement_locks: dict[str, float] = {}
GUEST_REQUIREMENT_COOLDOWN_SECONDS = 120


def _requirement_feature_enabled(db: Session) -> dict:
    seed_site_settings(db)
    site = get_site_settings(db)
    if not bool(site.get("enable_buyer_requirements", True)):
        raise HTTPException(status_code=404, detail="Not found")
    return site


def _clean_text(value: Optional[str], max_len: int) -> Optional[str]:
    if value is None:
        return None
    cleaned = " ".join(value.strip().split())
    if not cleaned:
        return None
    return cleaned[:max_len]


def _validate_requirement_text(value: str) -> str:
    cleaned = _clean_text(value, 500) or ""
    if len(cleaned) < 3:
        raise HTTPException(
            status_code=400,
            detail="Requirement description must be at least 3 characters",
        )
    return cleaned


def _validate_category_id(db: Session, category_id: Optional[int]) -> Optional[int]:
    if category_id is None:
        return None
    exists = db.query(Category.id).filter(Category.id == category_id).first()
    if not exists:
        raise HTTPException(status_code=400, detail="Invalid category")
    return category_id


@router.post("", response_model=RequirementLeadOut)
def create_requirement(
    payload: RequirementLeadCreate,
    current_user: User = Depends(require_roles("user", "admin")),
    db: Session = Depends(get_db),
) -> RequirementLeadOut:
    _requirement_feature_enabled(db)
    requirement_text = _validate_requirement_text(payload.requirement_text)
    category_id = _validate_category_id(db, payload.category_id)

    contact_phone = _clean_text(payload.contact_phone, 30)
    if payload.contact_opt_in:
        # Prefer user's phone if available.
        if not contact_phone and current_user.phone:
            contact_phone = current_user.phone
        if not contact_phone:
            raise HTTPException(status_code=400, detail="Phone is required when contact_opt_in is enabled")
        contact_phone = normalize_phone(contact_phone)

    lead = RequirementLead(
        user_id=current_user.id,
        category_id=category_id,
        requirement_text=requirement_text,
        location=_clean_text(payload.location, 120),
        contact_opt_in=bool(payload.contact_opt_in),
        allow_call=bool(payload.allow_call),
        allow_whatsapp=bool(payload.allow_whatsapp),
        contact_name=_clean_text(payload.contact_name, 120) or current_user.name,
        contact_phone=contact_phone if payload.contact_opt_in else None,
        status="pending",
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


@router.get("/mine", response_model=list[RequirementLeadOut])
def list_my_requirements(
    current_user: User = Depends(require_roles("user", "admin")),
    db: Session = Depends(get_db),
) -> list[RequirementLeadOut]:
    return (
        db.query(RequirementLead)
        .filter(RequirementLead.user_id == current_user.id)
        .order_by(RequirementLead.created_at.desc())
        .all()
    )


@router.delete("/{lead_id}")
def delete_my_requirement(
    lead_id: int,
    current_user: User = Depends(require_roles("user", "admin")),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    lead = db.query(RequirementLead).filter(RequirementLead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Requirement not found")
    if current_user.role != "admin" and lead.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Requirement not found")

    db.delete(lead)
    db.commit()
    return {"message": "Requirement deleted"}


@router.post("/guest", response_model=RequirementLeadOut)
def create_requirement_guest(
    payload: GuestRequirementLeadCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> RequirementLeadOut:
    _requirement_feature_enabled(db)

    ip = request.client.host if request.client else "unknown"
    lock_key = f"{ip}"
    now = time.time()
    if lock_key in guest_requirement_locks and now - guest_requirement_locks[lock_key] < GUEST_REQUIREMENT_COOLDOWN_SECONDS:
        raise HTTPException(status_code=429, detail="Too many requests. Please wait.")

    requirement_text = _validate_requirement_text(payload.requirement_text)
    category_id = _validate_category_id(db, payload.category_id)
    contact_phone = _clean_text(payload.guest_phone, 30)
    if payload.contact_opt_in:
        if not contact_phone:
            raise HTTPException(status_code=400, detail="Phone is required when contact_opt_in is enabled")
        contact_phone = normalize_phone(contact_phone)

    lead = RequirementLead(
        user_id=None,
        category_id=category_id,
        requirement_text=requirement_text,
        location=_clean_text(payload.location, 120),
        contact_opt_in=bool(payload.contact_opt_in),
        allow_call=bool(payload.allow_call),
        allow_whatsapp=bool(payload.allow_whatsapp),
        contact_name=_clean_text(payload.guest_name, 120),
        contact_phone=contact_phone if payload.contact_opt_in else None,
        status="pending",
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    guest_requirement_locks[lock_key] = now
    return lead


@router.get("/supplier-leads", response_model=list[RequirementLeadOut])
def list_leads_for_suppliers(
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> list[RequirementLeadOut]:
    seed_site_settings(db)
    site = get_site_settings(db)
    if not bool(site.get("enable_buyer_requirements", True)):
        raise HTTPException(status_code=404, detail="Not found")
    if not bool(site.get("enable_supplier_to_user_contact", False)):
        # Suppliers can still see leads list without phone details.
        share_phone = False
    else:
        share_phone = True

    if current_user.role == "supplier":
        approved_supplier = (
            db.query(Supplier)
            .filter(Supplier.user_id == current_user.id, Supplier.approved.is_(True), Supplier.blocked.is_(False))
            .first()
        )
        if not approved_supplier:
            raise HTTPException(status_code=403, detail="Supplier is not approved")

    leads = (
        db.query(RequirementLead)
        .filter(RequirementLead.status.in_(("approved", "open")))
        .order_by(RequirementLead.created_at.desc())
        .limit(50)
        .all()
    )

    if share_phone:
        return leads

    # Hide phone when sharing disabled.
    for lead in leads:
        lead.contact_phone = None
    return leads
