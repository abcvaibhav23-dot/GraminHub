"""Supplier public and supplier-role routes."""
from __future__ import annotations

import shutil
import time
import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import get_db, settings
from app.core.exceptions import NotFoundError
from app.core.security import get_current_user, require_roles
from app.models.booking import Booking
from app.models.category import Category
from app.models.supplier import Supplier
from app.models.user import User
from app.models.call_log import CallLog
from app.schemas.review_schema import ReviewCreate, ReviewOut
from app.schemas.booking_schema import BookingOut
from app.schemas.supplier_schema import (
    CategoryOut,
    CallResponse,
    SupplierCreate,
    SupplierOut,
    SupplierServiceCreate,
    SupplierServiceOut,
    SupplierServiceUpdate,
)
from app.schemas.user_schema import MessageResponse
from app.services.call_service import log_supplier_call
from app.services.review_service import create_or_update_review, list_supplier_reviews, rating_summary
from app.services.supplier_service import (
    add_supplier_service,
    create_supplier_profile,
    delete_supplier_service,
    list_supplier_profiles_for_user,
    list_supplier_services_for_user,
    search_suppliers,
    supplier_ids_for_user,
    update_supplier_profile,
    update_supplier_service,
)
from app.services.site_setting_service import get_site_settings, seed_site_settings


router = APIRouter(prefix="/api/suppliers", tags=["suppliers"])

# In-memory dictionary to prevent bot inflation of analytics
guest_call_locks = {}
GUEST_CALL_COOLDOWN_SECONDS = 300  # 5 minutes cooldown per supplier per IP
_ALLOWED_UPLOAD_EXTS = {"jpg", "jpeg", "png", "webp"}


@router.get("/categories", response_model=list[CategoryOut])
def list_supplier_categories_endpoint(db: Session = Depends(get_db)) -> list[CategoryOut]:
    return db.query(Category).order_by(Category.is_enabled.desc(), Category.name.asc()).all()


def _supplier_contact_flags(site: dict, supplier: Supplier) -> tuple[bool, bool, bool]:
    policy = str(site.get("supplier_contact_policy") or "open").strip().lower()
    featured_required = policy == "featured_only"

    base_phone = bool(site.get("show_supplier_phone", True))
    base_call = bool(site.get("enable_supplier_call", True))
    base_whatsapp = bool(site.get("enable_supplier_whatsapp", True))

    if featured_required and not bool(getattr(supplier, "featured", False)):
        return False, False, False

    phone_override = getattr(supplier, "phone_visible_override", None)
    call_override = getattr(supplier, "call_enabled_override", None)
    whatsapp_override = getattr(supplier, "whatsapp_enabled_override", None)

    phone_visible = base_phone and (True if phone_override is None else bool(phone_override))
    call_enabled = base_call and (True if call_override is None else bool(call_override))
    whatsapp_enabled = base_whatsapp and (True if whatsapp_override is None else bool(whatsapp_override))
    return phone_visible, call_enabled, whatsapp_enabled


@router.get("/search", response_model=list[SupplierOut])
def search_suppliers_endpoint(
    category_id: Optional[int] = Query(default=None),
    q: Optional[str] = Query(default=None, min_length=1),
    keyword: Optional[str] = Query(default=None, min_length=1),
    db: Session = Depends(get_db),
) -> list[SupplierOut]:
    seed_site_settings(db)
    site = get_site_settings(db)
    query_parts = [part.strip() for part in [q, keyword] if part and part.strip()]
    combined_query = " ".join(query_parts) if query_parts else None
    suppliers = search_suppliers(db, category_id=category_id, query_text=combined_query)
    for supplier in suppliers:
        phone_visible, call_enabled, whatsapp_enabled = _supplier_contact_flags(site, supplier)
        supplier.contact_phone_visible = phone_visible
        supplier.contact_call_enabled = call_enabled
        supplier.contact_whatsapp_enabled = whatsapp_enabled
        if not phone_visible:
            supplier.phone = ""
        supplier.services = [
            service
            for service in supplier.services
            if service.item_name and service.item_name.strip()
        ]
        avg_rating, total_reviews = rating_summary(db, supplier.id)
        supplier.average_rating = round(avg_rating, 2)
        supplier.total_reviews = total_reviews
    return suppliers


@router.get("/{supplier_id}", response_model=SupplierOut)
def get_supplier_details_endpoint(supplier_id: int, db: Session = Depends(get_db)) -> SupplierOut:
    seed_site_settings(db)
    site = get_site_settings(db)
    supplier = (
        db.query(Supplier)
        .filter(Supplier.id == supplier_id, Supplier.approved.is_(True), Supplier.blocked.is_(False))
        .first()
    )
    if not supplier:
        raise NotFoundError("Supplier not found")
    phone_visible, call_enabled, whatsapp_enabled = _supplier_contact_flags(site, supplier)
    supplier.contact_phone_visible = phone_visible
    supplier.contact_call_enabled = call_enabled
    supplier.contact_whatsapp_enabled = whatsapp_enabled
    if not phone_visible:
        supplier.phone = ""
    supplier.services = [
        service
        for service in supplier.services
        if service.item_name and service.item_name.strip()
    ]
    avg_rating, total_reviews = rating_summary(db, supplier.id)
    supplier.average_rating = round(avg_rating, 2)
    supplier.total_reviews = total_reviews
    return supplier


@router.post("/{supplier_id}/call", response_model=CallResponse)
def call_supplier(
    supplier_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CallResponse:
    seed_site_settings(db)
    site = get_site_settings(db)
    supplier = (
        db.query(Supplier)
        .filter(Supplier.id == supplier_id, Supplier.approved.is_(True), Supplier.blocked.is_(False))
        .first()
    )
    if not supplier:
        raise NotFoundError("Supplier not found, not approved, or blocked")

    phone_visible, call_enabled, _ = _supplier_contact_flags(site, supplier)
    if not call_enabled:
        raise HTTPException(status_code=403, detail="Supplier call is disabled by owner")

    _, supplier = log_supplier_call(db, current_user, supplier_id)
    phone = supplier.phone if phone_visible else ""
    return CallResponse(supplier_id=supplier.id, phone=phone)


@router.post("/{supplier_id}/guest/call", response_model=CallResponse)
def guest_call_supplier(
    supplier_id: int,
    request: Request,
    db: Session = Depends(get_db),
) -> CallResponse:
    seed_site_settings(db)
    site = get_site_settings(db)
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise NotFoundError("Supplier not found")

    phone_visible, call_enabled, _ = _supplier_contact_flags(site, supplier)
    if not call_enabled:
        raise HTTPException(status_code=403, detail="Supplier call is disabled by owner")
        
    ip = request.client.host if request.client else "unknown"
    lock_key = f"{ip}:{supplier_id}"
    now = time.time()
    
    # Only log the analytics event if the cooldown has passed for this IP
    if lock_key not in guest_call_locks or (now - guest_call_locks[lock_key] >= GUEST_CALL_COOLDOWN_SECONDS):
        guest_call_locks[lock_key] = now
        call_log = CallLog(user_id=None, supplier_id=supplier.id)
        db.add(call_log)
        db.commit()
    
    phone = supplier.phone if phone_visible else ""
    return CallResponse(supplier_id=supplier.id, phone=phone)


@router.post("/profile", response_model=SupplierOut)
def create_or_update_profile(
    payload: SupplierCreate,
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> SupplierOut:
    return create_supplier_profile(db, current_user, payload)


@router.get("/me/profiles", response_model=list[SupplierOut])
def list_my_supplier_profiles(
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> list[SupplierOut]:
    return list_supplier_profiles_for_user(db, current_user)


@router.put("/profiles/{supplier_id}", response_model=SupplierOut)
def update_supplier_profile_endpoint(
    supplier_id: int,
    payload: SupplierCreate,
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> SupplierOut:
    return update_supplier_profile(db, current_user, supplier_id, payload)


@router.post("/services", response_model=SupplierServiceOut)
def create_supplier_service_endpoint(
    payload: SupplierServiceCreate,
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> SupplierServiceOut:
    return add_supplier_service(db, current_user, payload)


@router.get("/me/services", response_model=list[SupplierServiceOut])
def list_my_supplier_services(
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> list[SupplierServiceOut]:
    return list_supplier_services_for_user(db, current_user)


@router.put("/services/{service_id}", response_model=SupplierServiceOut)
def update_supplier_service_endpoint(
    service_id: int,
    payload: SupplierServiceUpdate,
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> SupplierServiceOut:
    return update_supplier_service(db, current_user, service_id, payload)


@router.delete("/services/{service_id}", response_model=MessageResponse)
def delete_supplier_service_endpoint(
    service_id: int,
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> MessageResponse:
    delete_supplier_service(db, current_user, service_id)
    return MessageResponse(message="Supplier service deleted")


@router.get("/me/bookings", response_model=list[BookingOut])
def my_supplier_bookings(
    current_user: User = Depends(require_roles("supplier", "admin")),
    db: Session = Depends(get_db),
) -> list[BookingOut]:
    supplier_ids = supplier_ids_for_user(db, current_user.id)
    if not supplier_ids:
        raise NotFoundError("Supplier profile not found")

    return (
        db.query(Booking)
        .filter(Booking.supplier_id.in_(supplier_ids))
        .order_by(Booking.created_at.desc())
        .all()
    )


@router.get("/{supplier_id}/reviews", response_model=list[ReviewOut])
def list_supplier_reviews_endpoint(supplier_id: int, db: Session = Depends(get_db)) -> list[ReviewOut]:
    return list_supplier_reviews(db, supplier_id)


@router.post("/{supplier_id}/reviews", response_model=ReviewOut)
def add_supplier_review(
    supplier_id: int,
    payload: ReviewCreate,
    current_user: User = Depends(require_roles("user", "admin")),
    db: Session = Depends(get_db),
) -> ReviewOut:
    if payload.supplier_id != supplier_id:
        raise HTTPException(status_code=400, detail="Supplier ID mismatch")
    return create_or_update_review(db, current_user, supplier_id, payload)


@router.post("/upload-image")
def upload_service_image(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("supplier", "admin")),
) -> dict:
    if not settings.UPLOADS_ENABLED:
        raise HTTPException(status_code=501, detail="Uploads are disabled on this deployment")

    filename = (file.filename or "").strip()
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in _ALLOWED_UPLOAD_EXTS:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    upload_dir = Path(settings.UPLOADS_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    unique_name = f"{uuid.uuid4().hex}.{ext}"
    file_path = upload_dir / unique_name

    written = 0
    with open(file_path, "wb") as buffer:
        while True:
            chunk = file.file.read(1024 * 1024)
            if not chunk:
                break
            written += len(chunk)
            if written > settings.UPLOAD_MAX_BYTES:
                buffer.close()
                try:
                    file_path.unlink(missing_ok=True)
                except Exception:
                    pass
                raise HTTPException(status_code=413, detail="File too large")
            buffer.write(chunk)

    return {"url": f"/api/suppliers/uploads/{unique_name}"}


@router.get("/uploads/{filename}", include_in_schema=False)
def get_uploaded_file(
    filename: str,
) -> FileResponse:
    if not settings.UPLOADS_ENABLED:
        raise HTTPException(status_code=404, detail="Not found")

    safe = (filename or "").strip()
    if "/" in safe or "\\" in safe or ".." in safe:
        raise HTTPException(status_code=400, detail="Invalid filename")
    ext = safe.rsplit(".", 1)[-1].lower() if "." in safe else ""
    if ext not in _ALLOWED_UPLOAD_EXTS:
        raise HTTPException(status_code=404, detail="Not found")

    path = Path(settings.UPLOADS_DIR) / safe
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Not found")
    return FileResponse(path)
