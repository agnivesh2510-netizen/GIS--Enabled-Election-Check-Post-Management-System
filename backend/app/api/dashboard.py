import csv
import io
from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import (
    CashGoodsRecord, CheckPost, Incident, Inspection, User, Vehicle, VehicleDocument, Violation,
)
from app.schemas.schemas import AnalyticsOut, DashboardSummary, NamedCount, TrendPoint
from app.services.notifications import manager

router = APIRouter(prefix="/dashboard", tags=["Dashboard and analytics"])


def _window(range_: str, date_from: date | None, date_to: date | None) -> tuple[datetime, datetime, int]:
    today = datetime.now(timezone.utc).date()
    if range_ == "today":
        start, end, days = today, today, 1
    elif range_ == "7d":
        start, end, days = today - timedelta(days=6), today, 7
    elif range_ == "custom" and date_from and date_to:
        start, end = date_from, date_to
        days = max((date_to - date_from).days + 1, 1)
    else:
        start, end, days = today - timedelta(days=29), today, 30
    return (
        datetime.combine(start, time.min, tzinfo=timezone.utc),
        datetime.combine(end, time.max, tzinfo=timezone.utc),
        days,
    )


def _scope_ids(db: Session, user: User, check_post_id: int | None, station_id: int | None) -> list[int] | None:
    allowed = visible_checkpost_ids(db, user)
    q = db.query(CheckPost.id)
    if check_post_id:
        q = q.filter(CheckPost.id == check_post_id)
    if station_id:
        q = q.filter(CheckPost.assigned_station_id == station_id)
    ids = [r[0] for r in q.all()]
    if allowed is not None:
        ids = [i for i in ids if i in allowed]
    return ids


def _collect(db: Session, user: User, range_: str, date_from, date_to, check_post_id, station_id):
    start, end, days = _window(range_, date_from, date_to)
    ids = _scope_ids(db, user, check_post_id, station_id)
    if ids is None:
        ids = [r[0] for r in db.query(CheckPost.id).all()]
    if not ids:
        empty = DashboardSummary(
            active_check_posts=0, total_check_posts=0, vehicles_inspected=0, pending_inspections=0,
            total_violations=0, open_violations=0, open_incidents=0, pending_document_verifications=0,
            cash_goods_records=0, pending_cash_goods_approvals=0, detained_records=0, officers_on_duty=0,
        )
        return empty, [], [], [], [], [], []

    insp_base = db.query(Inspection).filter(
        Inspection.check_post_id.in_(ids), Inspection.inspected_at >= start, Inspection.inspected_at <= end
    )
    active_posts = db.query(func.count(CheckPost.id)).filter(
        CheckPost.id.in_(ids), CheckPost.operational_status == "ACTIVE"
    ).scalar() or 0
    total_posts = len(ids)
    vehicles = insp_base.with_entities(func.count(func.distinct(Inspection.vehicle_id))).scalar() or 0
    pending_insp = insp_base.with_entities(func.count(Inspection.id)).filter(Inspection.status == "PENDING").scalar() or 0
    officers = insp_base.with_entities(func.count(func.distinct(Inspection.officer_id))).scalar() or 0

    vio_base = db.query(Violation).join(Inspection, Inspection.id == Violation.inspection_id).filter(
        Inspection.check_post_id.in_(ids), Violation.reported_at >= start, Violation.reported_at <= end
    )
    total_vio = vio_base.with_entities(func.count(Violation.id)).scalar() or 0
    open_vio = vio_base.with_entities(func.count(Violation.id)).filter(
        Violation.status.notin_(["RESOLVED", "CLOSED"])
    ).scalar() or 0

    inc_base = (
        db.query(Incident)
        .join(Violation, Violation.id == Incident.violation_id)
        .join(Inspection, Inspection.id == Violation.inspection_id)
        .filter(Inspection.check_post_id.in_(ids), Incident.opened_at >= start, Incident.opened_at <= end)
    )
    open_inc = inc_base.with_entities(func.count(Incident.id)).filter(Incident.status != "CLOSED").scalar() or 0

    doc_base = db.query(VehicleDocument).join(Inspection, Inspection.id == VehicleDocument.inspection_id).filter(
        Inspection.check_post_id.in_(ids)
    )
    pending_docs = doc_base.with_entities(func.count(VehicleDocument.id)).filter(
        VehicleDocument.status == "PENDING"
    ).scalar() or 0

    cash_base = db.query(CashGoodsRecord).join(Inspection, Inspection.id == CashGoodsRecord.inspection_id).filter(
        Inspection.check_post_id.in_(ids), CashGoodsRecord.created_at >= start, CashGoodsRecord.created_at <= end
    )
    cash_count = cash_base.with_entities(func.count(CashGoodsRecord.id)).scalar() or 0
    pending_cash = cash_base.with_entities(func.count(CashGoodsRecord.id)).filter(
        CashGoodsRecord.approval_status == "PENDING"
    ).scalar() or 0
    detained = cash_base.with_entities(func.count(CashGoodsRecord.id)).filter(
        CashGoodsRecord.detention_status.in_(["DETAINED", "REFERRED"])
    ).scalar() or 0

    summary = DashboardSummary(
        active_check_posts=active_posts,
        total_check_posts=total_posts,
        vehicles_inspected=vehicles,
        pending_inspections=pending_insp,
        total_violations=total_vio,
        open_violations=open_vio,
        open_incidents=open_inc,
        pending_document_verifications=pending_docs,
        cash_goods_records=cash_count,
        pending_cash_goods_approvals=pending_cash,
        detained_records=detained,
        officers_on_duty=officers,
    )

    trend_rows = (
        db.query(func.date(Inspection.inspected_at), func.count(Inspection.id))
        .filter(Inspection.check_post_id.in_(ids), Inspection.inspected_at >= start, Inspection.inspected_at <= end)
        .group_by(func.date(Inspection.inspected_at))
        .all()
    )
    vio_rows = (
        db.query(func.date(Violation.reported_at), func.count(Violation.id))
        .join(Inspection, Inspection.id == Violation.inspection_id)
        .filter(Inspection.check_post_id.in_(ids), Violation.reported_at >= start, Violation.reported_at <= end)
        .group_by(func.date(Violation.reported_at))
        .all()
    )
    insp_map = {str(d): c for d, c in trend_rows}
    vio_map = {str(d): c for d, c in vio_rows}
    trend = []
    cursor = start.date()
    while cursor <= end.date():
        key = str(cursor)
        trend.append(TrendPoint(date=key, inspections=insp_map.get(key, 0), violations=vio_map.get(key, 0)))
        cursor += timedelta(days=1)

    comparison = (
        db.query(CheckPost.name, func.count(Inspection.id))
        .join(Inspection, Inspection.check_post_id == CheckPost.id, isouter=True)
        .filter(CheckPost.id.in_(ids))
        .filter((Inspection.id.is_(None)) | ((Inspection.inspected_at >= start) & (Inspection.inspected_at <= end)))
        .group_by(CheckPost.name)
        .order_by(func.count(Inspection.id).desc())
        .all()
    )
    vehicle_cat = (
        db.query(Vehicle.vehicle_type, func.count(Inspection.id))
        .join(Inspection, Inspection.vehicle_id == Vehicle.id)
        .filter(Inspection.check_post_id.in_(ids), Inspection.inspected_at >= start, Inspection.inspected_at <= end)
        .group_by(Vehicle.vehicle_type)
        .all()
    )
    vio_cat = (
        db.query(Violation.category, func.count(Violation.id))
        .join(Inspection, Inspection.id == Violation.inspection_id)
        .filter(Inspection.check_post_id.in_(ids), Violation.reported_at >= start, Violation.reported_at <= end)
        .group_by(Violation.category)
        .all()
    )
    inc_status = (
        db.query(Incident.status, func.count(Incident.id))
        .join(Violation, Violation.id == Incident.violation_id)
        .join(Inspection, Inspection.id == Violation.inspection_id)
        .filter(Inspection.check_post_id.in_(ids), Incident.opened_at >= start, Incident.opened_at <= end)
        .group_by(Incident.status)
        .all()
    )
    sev = (
        db.query(Violation.severity, func.count(Violation.id))
        .join(Inspection, Inspection.id == Violation.inspection_id)
        .filter(Inspection.check_post_id.in_(ids), Violation.reported_at >= start, Violation.reported_at <= end)
        .group_by(Violation.severity)
        .all()
    )
    return (
        summary,
        trend,
        [NamedCount(label=n, value=c) for n, c in comparison],
        [NamedCount(label=t, value=c) for t, c in vehicle_cat],
        [NamedCount(label=c_, value=c) for c_, c in vio_cat],
        [NamedCount(label=s, value=c) for s, c in inc_status],
        [NamedCount(label=s, value=c) for s, c in sev],
    )


@router.get("/summary", response_model=DashboardSummary)
def summary(
    range: str = Query("30d", pattern="^(today|7d|30d|custom)$"),
    date_from: date | None = None,
    date_to: date | None = None,
    check_post_id: int | None = None,
    station_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return _collect(db, user, range, date_from, date_to, check_post_id, station_id)[0]


@router.get("/analytics", response_model=AnalyticsOut)
def analytics(
    range: str = Query("30d", pattern="^(today|7d|30d|custom)$"),
    date_from: date | None = None,
    date_to: date | None = None,
    check_post_id: int | None = None,
    station_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    data = _collect(db, user, range, date_from, date_to, check_post_id, station_id)
    return AnalyticsOut(
        summary=data[0],
        inspection_trend=data[1],
        checkpost_comparison=data[2],
        vehicle_category=data[3],
        violation_category=data[4],
        incident_status=data[5],
        severity_breakdown=data[6],
    )


@router.get("/export.csv", summary="CSV export of the analytics snapshot")
def export_csv(
    range: str = Query("30d", pattern="^(today|7d|30d|custom)$"),
    date_from: date | None = None,
    date_to: date | None = None,
    check_post_id: int | None = None,
    station_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    summary_row, trend, comparison, vehicle_cat, vio_cat, inc_status, sev = _collect(
        db, user, range, date_from, date_to, check_post_id, station_id
    )
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Election Check Post Management System - analytics export"])
    writer.writerow(["Generated at", datetime.now(timezone.utc).isoformat()])
    writer.writerow(["Range", range])
    writer.writerow([])
    writer.writerow(["Metric", "Value"])
    for key, value in summary_row.model_dump().items():
        writer.writerow([key, value])
    writer.writerow([])
    writer.writerow(["Date", "Inspections", "Violations"])
    for point in trend:
        writer.writerow([point.date, point.inspections, point.violations])
    for title, rows in (
        ("Check post comparison", comparison),
        ("Vehicle category", vehicle_cat),
        ("Violation category", vio_cat),
        ("Incident status", inc_status),
        ("Violation severity", sev),
    ):
        writer.writerow([])
        writer.writerow([title])
        writer.writerow(["Label", "Count"])
        for row in rows:
            writer.writerow([row.label, row.value])
    buffer.seek(0)
    filename = f"ecp-analytics-{range}-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M')}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/live", summary="Live monitoring snapshot")
def live_snapshot(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ids = _scope_ids(db, user, None, None)
    q = db.query(Inspection)
    if ids is not None:
        q = q.filter(Inspection.check_post_id.in_(ids))
    recent = q.order_by(Inspection.inspected_at.desc()).limit(15).all()
    return {
        "connected_clients": manager.online_count(),
        "recent_inspections": [
            {
                "id": r.id,
                "reference_number": r.reference_number,
                "check_post": r.check_post.name if r.check_post else None,
                "vehicle": r.vehicle.registration_number if r.vehicle else None,
                "officer": r.officer.full_name if r.officer else None,
                "status": r.status,
                "inspected_at": r.inspected_at,
            }
            for r in recent
        ],
    }
