from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import Optional

from app.core.config import get_db
from app.core.security import require_roles
from app.models.user import User
from app.models.supplier import Supplier
from app.models.booking import Booking
from app.models.call_log import CallLog  # Adjust import if your model name differs

router = APIRouter(prefix="/api/admin/analytics", tags=["admin-analytics"])

@router.get("/supplier-leads")
def get_supplier_leads(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin"))
):
    """
    Admin endpoint to aggregate total calls and WhatsApp clicks per supplier.
    Includes optional date range filtering.
    """
    # 1. Aggregate Call Logs per supplier
    call_query = db.query(CallLog.supplier_id, func.count(CallLog.id).label("total_calls"))
    if start_date:
        call_query = call_query.filter(CallLog.created_at >= start_date)
    if end_date:
        call_query = call_query.filter(CallLog.created_at <= end_date)

    call_counts = call_query.group_by(CallLog.supplier_id).subquery()

    # 2. Aggregate WhatsApp Bookings per supplier
    wa_query = (
        db.query(Booking.supplier_id, func.count(Booking.id).label("total_wa_clicks"))
        .filter(Booking.details.ilike("%WhatsApp%"))
    )
    if start_date:
        wa_query = wa_query.filter(Booking.created_at >= start_date)
    if end_date:
        wa_query = wa_query.filter(Booking.created_at <= end_date)

    wa_counts = wa_query.group_by(Booking.supplier_id).subquery()

    # 3. Outer join with Suppliers to get a complete list, ordered by most popular
    results = (
        db.query(
            Supplier.id,
            Supplier.business_name,
            Supplier.phone,
            func.coalesce(call_counts.c.total_calls, 0).label("calls"),
            func.coalesce(wa_counts.c.total_wa_clicks, 0).label("whatsapp_clicks")
        )
        .outerjoin(call_counts, Supplier.id == call_counts.c.supplier_id)
        .outerjoin(wa_counts, Supplier.id == wa_counts.c.supplier_id)
        .order_by(
            (func.coalesce(call_counts.c.total_calls, 0) + func.coalesce(wa_counts.c.total_wa_clicks, 0)).desc()
        )
        .all()
    )

    # 4. Format and return the response
    return [
        {
            "supplier_id": r.id,
            "business_name": r.business_name,
            "phone": r.phone,
            "total_calls": r.calls,
            "total_whatsapp_clicks": r.whatsapp_clicks,
            "total_leads": r.calls + r.whatsapp_clicks
        }
        for r in results
    ]
