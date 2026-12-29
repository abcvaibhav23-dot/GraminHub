"""Admin routes."""
from __future__ import annotations

import logging
import re
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import get_db
from app.core.exceptions import ConflictError
from app.core.security import require_roles
from datetime import datetime

from app.models.booking import Booking
from app.models.call_log import CallLog
from app.models.category import Category
from app.models.email_otp_challenge import EmailOtpChallenge
from app.models.otp_challenge import OtpChallenge
from app.models.requirement import RequirementLead
from app.models.review import Review
from app.models.supplier import Supplier
from app.models.user import User
from app.schemas.booking_schema import BookingOut
from app.schemas.supplier_schema import CategoryOut, SupplierCreate, SupplierOut
from app.schemas.requirement_schema import RequirementLeadOut
from app.schemas.site_setting_schema import SiteSettingsOut, SiteSettingsUpdate
from app.schemas.user_schema import MessageResponse, UserOut
from app.services.supplier_service import create_supplier_profile, delete_supplier_service
from app.services.site_setting_service import get_site_settings, seed_site_settings, update_site_settings
from app.services.user_service import (
    get_or_create_email_role_user,
    get_or_create_phone_role_user,
    normalize_phone,
)


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/admin", tags=["admin"])


class CategoryCreate(BaseModel):
    key: Optional[str] = Field(default=None, max_length=80)
    name: str = Field(min_length=2, max_length=100)
    is_enabled: bool = Field(default=False)


class CategoryUpdate(BaseModel):
    is_enabled: bool


class RequirementStatusUpdate(BaseModel):
    status: Literal["pending", "approved", "rejected"]


def _category_key_from_name(name: str) -> str:
    safe = []
    for ch in name.strip().lower():
        if ch.isalnum():
            safe.append(ch)
        elif ch in {" ", "-", "/"}:
            safe.append("_")
    out = "_".join("".join(safe).split("_"))
    return out[:80] or "category"


def _clean_optional_email(email: Optional[str]) -> Optional[str]:
    if email is None:
        return None
    normalized = email.strip().lower()
    if not normalized:
        return None
    if len(normalized) > 255 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
        raise HTTPException(status_code=400, detail="Invalid email address")
    return normalized


class ManagedUserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=30)
    role: str = Field(default="user")


class ManagedUserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=30)
    role: Optional[str] = Field(default=None)
    blocked: Optional[bool] = Field(default=None)


class ManagedSupplierCreate(BaseModel):
    owner_name: str = Field(min_length=2, max_length=120)
    owner_email: Optional[str] = Field(default=None, max_length=255)
    owner_phone: Optional[str] = Field(default=None, max_length=30)
    business_name: str = Field(min_length=2, max_length=150)
    supplier_phone: str = Field(min_length=7, max_length=30)
    address: str = Field(min_length=5, max_length=300)


class ManagedSupplierUpdate(BaseModel):
    business_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, min_length=7, max_length=30)
    address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    approved: Optional[bool] = Field(default=None)
    blocked: Optional[bool] = Field(default=None)


class AdminSupplierOut(BaseModel):
    id: int
    user_id: int
    business_name: str
    phone: str
    address: str
    approved: bool
    blocked: bool
    owner_name: Optional[str] = None
    owner_email: Optional[str] = None
    owner_phone: Optional[str] = None
    owner_blocked: bool = False


def _get_supplier_or_404(db: Session, supplier_id: int) -> Supplier:
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return supplier


def _get_user_or_404(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _serialize_admin_supplier(supplier: Supplier, owner: Optional[User]) -> AdminSupplierOut:
    return AdminSupplierOut(
        id=supplier.id,
        user_id=supplier.user_id,
        business_name=supplier.business_name,
        phone=supplier.phone,
        address=supplier.address,
        approved=bool(supplier.approved),
        blocked=bool(supplier.blocked),
        owner_name=owner.name if owner else None,
        owner_email=owner.email if owner else None,
        owner_phone=owner.phone if owner else None,
        owner_blocked=bool(owner.blocked) if owner else False,
    )


@router.get("/users", response_model=list[UserOut])
def list_users_endpoint(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[UserOut]:
    return db.query(User).order_by(User.id.asc()).all()


@router.post("/users", response_model=UserOut)
def create_managed_user_endpoint(
    payload: ManagedUserCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserOut:
    safe_role = payload.role.strip().lower()
    if safe_role not in {"user", "supplier"}:
        raise HTTPException(status_code=400, detail="Role must be user or supplier")

    clean_email = _clean_optional_email(payload.email)
    raw_phone = (payload.phone or "").strip()
    clean_phone = normalize_phone(raw_phone) if raw_phone else None
    if clean_phone and len(clean_phone) < 7:
        raise HTTPException(status_code=400, detail="Invalid phone number")
    if not clean_email and not clean_phone:
        raise HTTPException(status_code=400, detail="Email or phone is required")

    if clean_email:
        user = get_or_create_email_role_user(
            db,
            email=clean_email,
            role=safe_role,
            name=payload.name.strip(),
        )
        if clean_phone:
            existing_phone = db.query(User).filter(User.phone == clean_phone, User.id != user.id).first()
            if existing_phone:
                raise ConflictError("Phone already exists")
            user.phone = clean_phone
    else:
        user = get_or_create_phone_role_user(
            db,
            phone=clean_phone or "",
            role=safe_role,
            name=payload.name.strip(),
        )
    user.blocked = False
    db.commit()
    db.refresh(user)
    logger.info("Managed user created/updated user_id=%s role=%s", user.id, user.role)
    return user


@router.patch("/users/{user_id}", response_model=UserOut)
def update_managed_user_endpoint(
    user_id: int,
    payload: ManagedUserUpdate,
    current_admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserOut:
    user = _get_user_or_404(db, user_id)

    if payload.name is not None:
        clean_name = " ".join(payload.name.strip().split())
        if len(clean_name) < 2:
            raise HTTPException(status_code=400, detail="Name is required")
        user.name = clean_name

    if payload.email is not None:
        clean_email = _clean_optional_email(payload.email)
        if not clean_email:
            raise HTTPException(status_code=400, detail="Invalid email address")
        existing = db.query(User).filter(User.email == clean_email, User.id != user.id).first()
        if existing:
            raise ConflictError("Email already exists")
        if clean_email != user.email:
            db.query(EmailOtpChallenge).filter(
                EmailOtpChallenge.email == user.email,
                EmailOtpChallenge.consumed_at.is_(None),
            ).update({EmailOtpChallenge.consumed_at: datetime.utcnow()}, synchronize_session=False)
        user.email = clean_email

    if payload.phone is not None:
        raw_phone = payload.phone.strip()
        old_phone = user.phone
        if not raw_phone:
            user.phone = None
        else:
            clean_phone = normalize_phone(raw_phone)
            if len(clean_phone) < 7:
                raise HTTPException(status_code=400, detail="Invalid phone number")
            existing_phone = db.query(User).filter(User.phone == clean_phone, User.id != user.id).first()
            if existing_phone:
                raise ConflictError("Phone already exists")
            user.phone = clean_phone
        if old_phone and old_phone != user.phone:
            db.query(OtpChallenge).filter(
                OtpChallenge.phone == old_phone,
                OtpChallenge.consumed_at.is_(None),
            ).update({OtpChallenge.consumed_at: datetime.utcnow()}, synchronize_session=False)

    if payload.role is not None:
        safe_role = payload.role.strip().lower()
        if user.id == current_admin.id and safe_role != "admin":
            raise ConflictError("Admin cannot change own role")
        if user.role == "admin" and safe_role != "admin":
            raise ConflictError("Cannot demote admin account")
        if safe_role not in {"user", "supplier", "admin"}:
            raise HTTPException(status_code=400, detail="Role must be user or supplier")
        user.role = safe_role

    if payload.blocked is not None:
        if user.id == current_admin.id and payload.blocked:
            raise ConflictError("Admin cannot block own account")
        user.blocked = bool(payload.blocked)

    db.commit()
    db.refresh(user)
    logger.info("Managed user updated user_id=%s by_admin_id=%s", user.id, current_admin.id)
    return user


@router.get("/suppliers", response_model=list[AdminSupplierOut])
def list_all_suppliers_endpoint(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[AdminSupplierOut]:
    rows = (
        db.query(Supplier, User)
        .outerjoin(User, Supplier.user_id == User.id)
        .order_by(Supplier.id.asc())
        .all()
    )
    return [_serialize_admin_supplier(supplier, owner) for supplier, owner in rows]


@router.post("/suppliers", response_model=SupplierOut)
def create_managed_supplier_endpoint(
    payload: ManagedSupplierCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> SupplierOut:
    clean_owner_email = _clean_optional_email(payload.owner_email)
    raw_owner_phone = (payload.owner_phone or "").strip()
    clean_owner_phone = normalize_phone(raw_owner_phone) if raw_owner_phone else None
    if clean_owner_phone and len(clean_owner_phone) < 7:
        raise HTTPException(status_code=400, detail="Invalid phone number")
    if not clean_owner_email and not clean_owner_phone:
        raise HTTPException(status_code=400, detail="Owner email or phone is required")

    if clean_owner_email:
        supplier_owner = get_or_create_email_role_user(
            db,
            email=clean_owner_email,
            role="supplier",
            name=payload.owner_name.strip(),
        )
        if clean_owner_phone:
            existing_phone = (
                db.query(User)
                .filter(User.phone == clean_owner_phone, User.id != supplier_owner.id)
                .first()
            )
            if existing_phone:
                raise ConflictError("Phone already exists")
            supplier_owner.phone = clean_owner_phone
    else:
        supplier_owner = get_or_create_phone_role_user(
            db,
            phone=clean_owner_phone or "",
            role="supplier",
            name=payload.owner_name.strip(),
        )
    supplier_owner.blocked = False
    db.commit()
    db.refresh(supplier_owner)

    supplier = create_supplier_profile(
        db,
        supplier_owner,
        SupplierCreate(
            business_name=payload.business_name,
            phone=payload.supplier_phone,
            address=payload.address,
        ),
    )
    supplier.approved = True
    supplier.blocked = False
    db.commit()
    db.refresh(supplier)
    logger.info("Managed supplier created supplier_id=%s user_id=%s", supplier.id, supplier_owner.id)
    return supplier


@router.patch("/suppliers/{supplier_id}", response_model=AdminSupplierOut)
def update_managed_supplier_endpoint(
    supplier_id: int,
    payload: ManagedSupplierUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> AdminSupplierOut:
    supplier = _get_supplier_or_404(db, supplier_id)
    if payload.business_name is not None:
        clean_business = " ".join(payload.business_name.strip().split())
        if len(clean_business) < 2:
            raise HTTPException(status_code=400, detail="Business name is required")
        supplier.business_name = clean_business
    if payload.phone is not None:
        supplier.phone = normalize_phone(payload.phone)
    if payload.address is not None:
        clean_address = " ".join(payload.address.strip().split())
        if len(clean_address) < 5:
            raise HTTPException(status_code=400, detail="Address is required")
        supplier.address = clean_address
    if payload.approved is not None:
        supplier.approved = bool(payload.approved)
    if payload.blocked is not None:
        supplier.blocked = bool(payload.blocked)
    db.commit()
    db.refresh(supplier)
    owner = db.query(User).filter(User.id == supplier.user_id).first()
    logger.info("Managed supplier updated supplier_id=%s", supplier.id)
    return _serialize_admin_supplier(supplier, owner)


@router.get("/pending-suppliers", response_model=list[SupplierOut])
def list_pending_suppliers_endpoint(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[SupplierOut]:
    return db.query(Supplier).filter(Supplier.approved.is_(False)).order_by(Supplier.id.asc()).all()


@router.post("/suppliers/{supplier_id}/approve", response_model=MessageResponse)
def approve_supplier(
    supplier_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    supplier = _get_supplier_or_404(db, supplier_id)

    supplier.approved = True
    supplier.blocked = False
    db.commit()
    logger.info("Supplier approved: supplier_id=%s", supplier_id)
    return MessageResponse(message="Supplier approved")


@router.post("/suppliers/{supplier_id}/block", response_model=MessageResponse)
def block_supplier(
    supplier_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    supplier = _get_supplier_or_404(db, supplier_id)

    supplier.blocked = True
    db.commit()
    logger.info("Supplier blocked: supplier_id=%s", supplier_id)
    return MessageResponse(message="Supplier blocked")


@router.post("/suppliers/{supplier_id}/unblock", response_model=MessageResponse)
def unblock_supplier(
    supplier_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    supplier = _get_supplier_or_404(db, supplier_id)

    supplier.blocked = False
    db.commit()
    logger.info("Supplier unblocked: supplier_id=%s", supplier_id)
    return MessageResponse(message="Supplier unblocked")


@router.delete("/suppliers/{supplier_id}", response_model=MessageResponse)
def delete_supplier(
    supplier_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    supplier = _get_supplier_or_404(db, supplier_id)

    db.query(Booking).filter(Booking.supplier_id == supplier.id).delete(synchronize_session=False)
    db.query(Review).filter(Review.supplier_id == supplier.id).delete(synchronize_session=False)
    db.query(CallLog).filter(CallLog.supplier_id == supplier.id).delete(synchronize_session=False)
    db.delete(supplier)
    db.commit()
    logger.info("Supplier deleted: supplier_id=%s", supplier_id)
    return MessageResponse(message="Supplier deleted")


@router.delete("/users/{user_id}", response_model=MessageResponse)
def delete_user(
    user_id: int,
    current_admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if user_id == current_admin.id:
        raise ConflictError("Admin cannot delete own account")

    user = _get_user_or_404(db, user_id)

    suppliers = db.query(Supplier).filter(Supplier.user_id == user.id).all()
    supplier_ids = [s.id for s in suppliers]
    if supplier_ids:
        db.query(Booking).filter(Booking.supplier_id.in_(supplier_ids)).delete(synchronize_session=False)
        db.query(Review).filter(Review.supplier_id.in_(supplier_ids)).delete(synchronize_session=False)
        db.query(CallLog).filter(CallLog.supplier_id.in_(supplier_ids)).delete(synchronize_session=False)
    db.query(Booking).filter(Booking.user_id == user.id).delete(synchronize_session=False)
    db.query(Review).filter(Review.user_id == user.id).delete(synchronize_session=False)
    db.query(CallLog).filter(CallLog.user_id == user.id).delete(synchronize_session=False)
    db.query(RequirementLead).filter(RequirementLead.user_id == user.id).update(
        {RequirementLead.user_id: None}, synchronize_session=False
    )
    db.query(EmailOtpChallenge).filter(EmailOtpChallenge.email == user.email).delete(
        synchronize_session=False
    )
    if user.phone:
        db.query(OtpChallenge).filter(OtpChallenge.phone == user.phone).delete(
            synchronize_session=False
        )
    for supplier in suppliers:
        db.delete(supplier)

    db.delete(user)
    db.commit()
    logger.info("User deleted: user_id=%s by_admin_id=%s", user_id, current_admin.id)
    return MessageResponse(message="User deleted")


@router.post("/users/{user_id}/block", response_model=MessageResponse)
def block_user(
    user_id: int,
    current_admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if user_id == current_admin.id:
        raise ConflictError("Admin cannot block own account")
    user = _get_user_or_404(db, user_id)
    user.blocked = True
    db.commit()
    logger.info("User blocked: user_id=%s by_admin_id=%s", user_id, current_admin.id)
    return MessageResponse(message="User blocked")


@router.post("/users/{user_id}/unblock", response_model=MessageResponse)
def unblock_user(
    user_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    user = _get_user_or_404(db, user_id)
    user.blocked = False
    db.commit()
    logger.info("User unblocked: user_id=%s", user_id)
    return MessageResponse(message="User unblocked")


@router.delete("/services/{service_id}", response_model=MessageResponse)
def delete_supplier_item_by_service_id(
    service_id: int,
    current_admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_supplier_service(db, current_admin, service_id)
    return MessageResponse(message="Supplier item deleted")


@router.get("/requirements", response_model=list[RequirementLeadOut])
def list_requirement_leads_for_admin(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[RequirementLeadOut]:
    return db.query(RequirementLead).order_by(RequirementLead.created_at.desc()).all()


@router.patch("/requirements/{lead_id}", response_model=RequirementLeadOut)
def update_requirement_status(
    lead_id: int,
    payload: RequirementStatusUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> RequirementLeadOut:
    lead = db.query(RequirementLead).filter(RequirementLead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Requirement not found")

    lead.status = payload.status
    db.commit()
    db.refresh(lead)
    return lead


@router.delete("/requirements/{lead_id}", response_model=MessageResponse)
def delete_requirement_for_admin(
    lead_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    lead = db.query(RequirementLead).filter(RequirementLead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Requirement not found")
    db.delete(lead)
    db.commit()
    return MessageResponse(message="Requirement deleted")


@router.post("/categories", response_model=MessageResponse)
def create_category_endpoint(
    payload: CategoryCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    name = " ".join(payload.name.strip().split())
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Category name is required")

    key = (payload.key or "").strip().lower() or _category_key_from_name(name)
    exists = db.query(Category).filter((Category.key == key) | Category.name.ilike(name)).first()
    if exists:
        raise ConflictError("Category already exists")

    db.add(Category(key=key, name=name, is_enabled=payload.is_enabled))
    db.commit()
    logger.info("Category created name=%s", name)
    return MessageResponse(message="Category created")


@router.patch("/categories/{category_id}", response_model=CategoryOut)
def update_category_endpoint(
    category_id: int,
    payload: CategoryUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> CategoryOut:
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    category.is_enabled = payload.is_enabled
    db.commit()
    db.refresh(category)
    logger.info("Category updated id=%s is_enabled=%s", category.id, category.is_enabled)
    return category


@router.get("/site-settings", response_model=SiteSettingsOut)
def get_admin_site_settings(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> SiteSettingsOut:
    seed_site_settings(db)
    data = get_site_settings(db)
    return SiteSettingsOut(
        show_supplier_phone=data["show_supplier_phone"],
        enable_supplier_call=data["enable_supplier_call"],
        enable_supplier_whatsapp=data["enable_supplier_whatsapp"],
        public_support_email=str(data.get("public_support_email") or ""),
        public_support_phone=str(data.get("public_support_phone") or ""),
        public_support_whatsapp=str(data.get("public_support_whatsapp") or ""),
    )


@router.put("/site-settings", response_model=SiteSettingsOut)
def update_admin_site_settings(
    payload: SiteSettingsUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> SiteSettingsOut:
    seed_site_settings(db)
    updates: dict[str, object] = {}
    if payload.show_supplier_phone is not None:
        updates["show_supplier_phone"] = payload.show_supplier_phone
    if payload.enable_supplier_call is not None:
        updates["enable_supplier_call"] = payload.enable_supplier_call
    if payload.enable_supplier_whatsapp is not None:
        updates["enable_supplier_whatsapp"] = payload.enable_supplier_whatsapp

    def _clean_contact(value: Optional[str], max_len: int = 100) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            return ""
        if len(cleaned) > max_len:
            raise HTTPException(status_code=400, detail="Contact value is too long")
        return cleaned

    if payload.public_support_email is not None:
        updates["public_support_email"] = _clean_contact(payload.public_support_email, max_len=120) or ""
    if payload.public_support_phone is not None:
        updates["public_support_phone"] = _clean_contact(payload.public_support_phone, max_len=30) or ""
    if payload.public_support_whatsapp is not None:
        updates["public_support_whatsapp"] = _clean_contact(payload.public_support_whatsapp, max_len=30) or ""

    data = update_site_settings(db, updates)
    return SiteSettingsOut(
        show_supplier_phone=data["show_supplier_phone"],
        enable_supplier_call=data["enable_supplier_call"],
        enable_supplier_whatsapp=data["enable_supplier_whatsapp"],
        public_support_email=str(data.get("public_support_email") or ""),
        public_support_phone=str(data.get("public_support_phone") or ""),
        public_support_whatsapp=str(data.get("public_support_whatsapp") or ""),
    )


@router.get("/bookings", response_model=list[BookingOut])
def list_all_bookings_endpoint(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[BookingOut]:
    return db.query(Booking).order_by(Booking.created_at.desc()).all()
