import random
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, selectinload

from app.core.deps import assert_checkpost_scope, get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import (
    CashGoodsRecord, CheckPost, Driver, Evidence, Inspection, Passenger, Role, User,
    Vehicle, VehicleDocument, Violation,
)
from app.schemas.schemas import (
    DriverIn, DocumentOut, InspectionCreate, InspectionDetail, InspectionOut, InspectionUpdate,
    Page, VehicleOut,
)
from app.services.audit import log_action
from app.services.notifications import ALL_COMMAND_ROLES, broadcast, log_activity, raise_alert

router = APIRouter(prefix="/inspections", tags=["Vehicle inspections"])


def generate_reference(db: Session, prefix: str, model) -> str:
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    for _ in range(20):
        candidate = f"{prefix}-{stamp}-{random.randint(1000, 9999)}"
        if not db.query(model.id).filter(model.reference_number == candidate).first():
            return candidate
    raise HTTPException(status_code=500, detail="Could not allocate a reference number")


def _scope_filter(q, db: Session, user: User):
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter(Inspection.check_post_id.in_(allowed))
    return q


def _serialize(db: Session, row: Inspection, detail: bool = False) -> InspectionDetail | InspectionOut:
    base = InspectionDetail if detail else InspectionOut
    item = base.model_validate(row)
    item.check_post_name = row.check_post.name if row.check_post else None
    item.officer_name = row.officer.full_name if row.officer else None
    item.vehicle = VehicleOut.model_validate(row.vehicle) if row.vehicle else None
    item.driver_count = len(row.drivers)
    item.passenger_count = len(row.passengers)
    item.violation_count = len(row.violations)
    item.evidence_count = db.query(func.count(Evidence.id)).filter(Evidence.inspection_id == row.id).scalar() or 0
    if detail:
        item.drivers = row.drivers
        item.passengers = row.passengers
        docs = []
        for d in row.documents:
            doc = DocumentOut.model_validate(d)
            doc.verified_by_name = d.verified_by.full_name if d.verified_by else None
            docs.append(doc)
        item.documents = docs
        item.cash_goods = row.cash_goods
        item.violations = [
            {
                "id": v.id,
                "reference_number": v.reference_number,
                "inspection_id": v.inspection_id,
                "category": v.category,
                "description": v.description,
                "severity": v.severity,
                "status": v.status,
                "assigned_officer_id": v.assigned_officer_id,
                "assigned_officer_name": v.assigned_officer.full_name if v.assigned_officer else None,
                "reported_by_id": v.reported_by_id,
                "reported_by_name": None,
                "reported_at": v.reported_at,
                "resolved_at": v.resolved_at,
                "incident_count": len(v.incidents),
            }
            for v in row.violations
        ]
    return item


@router.get("", response_model=Page[InspectionOut])
def list_inspections(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    check_post_id: int | None = None,
    status: str | None = None,
    search: str | None = Query(None, description="Registration number or inspection reference"),
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = (
        db.query(Inspection)
        .options(
            selectinload(Inspection.vehicle),
            selectinload(Inspection.check_post),
            selectinload(Inspection.officer),
            selectinload(Inspection.drivers),
            selectinload(Inspection.passengers),
            selectinload(Inspection.violations),
        )
    )
    q = _scope_filter(q, db, user)
    if check_post_id:
        q = q.filter(Inspection.check_post_id == check_post_id)
    if status:
        q = q.filter(Inspection.status == status.upper())
    if date_from:
        q = q.filter(Inspection.inspected_at >= date_from)
    if date_to:
        q = q.filter(Inspection.inspected_at <= date_to)
    if search:
        like = f"%{search.strip().upper()}%"
        q = q.join(Vehicle, Vehicle.id == Inspection.vehicle_id).filter(
            or_(Vehicle.registration_number.ilike(like), Inspection.reference_number.ilike(like))
        )
    total = q.count()
    rows = q.order_by(Inspection.inspected_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return Page[InspectionOut](
        items=[_serialize(db, r) for r in rows], total=total, page=page, page_size=page_size
    )


@router.get("/{inspection_id}", response_model=InspectionDetail)
def get_inspection(inspection_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = (
        db.query(Inspection)
        .options(
            selectinload(Inspection.vehicle),
            selectinload(Inspection.check_post),
            selectinload(Inspection.officer),
            selectinload(Inspection.drivers),
            selectinload(Inspection.passengers),
            selectinload(Inspection.documents).selectinload(VehicleDocument.verified_by),
            selectinload(Inspection.cash_goods),
            selectinload(Inspection.violations),
        )
        .filter(Inspection.id == inspection_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Inspection not found")
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and row.check_post_id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    return _serialize(db, row, detail=True)


@router.get("/{inspection_id}/history", response_model=list[InspectionOut])
def vehicle_history(inspection_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = db.get(Inspection, inspection_id)
    if not row:
        raise HTTPException(status_code=404, detail="Inspection not found")
    rows = (
        db.query(Inspection)
        .options(selectinload(Inspection.vehicle), selectinload(Inspection.check_post), selectinload(Inspection.officer),
                 selectinload(Inspection.drivers), selectinload(Inspection.passengers), selectinload(Inspection.violations))
        .filter(Inspection.vehicle_id == row.vehicle_id)
        .order_by(Inspection.inspected_at.desc())
        .limit(25)
        .all()
    )
    return [_serialize(db, r) for r in rows]


@router.post("", response_model=InspectionDetail, status_code=201)
def create_inspection(
    payload: InspectionCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    post = db.get(CheckPost, payload.check_post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Check post not found")
    if user.role == Role.CHECKPOST_OFFICER:
        assert_checkpost_scope(db, user, payload.check_post_id)
    elif user.role not in ALL_COMMAND_ROLES:
        raise HTTPException(status_code=403, detail="Not permitted to register inspections")
    if post.operational_status != "ACTIVE":
        raise HTTPException(status_code=400, detail=f"Check post is {post.operational_status}; inspections cannot be registered")

    reg = payload.vehicle.registration_number.strip().upper()
    if len(reg) < 6:
        raise HTTPException(status_code=422, detail="Registration number looks invalid")
    vehicle = db.query(Vehicle).filter(Vehicle.registration_number == reg).first()
    if not vehicle:
        vehicle = Vehicle(**{**payload.vehicle.model_dump(), "registration_number": reg})
        db.add(vehicle)
        db.flush()

    inspection = Inspection(
        reference_number=generate_reference(db, "INS", Inspection),
        check_post_id=post.id,
        officer_id=user.id,
        vehicle_id=vehicle.id,
        inspection_type=payload.inspection_type,
        direction=payload.direction,
        purpose_of_travel=payload.purpose_of_travel,
        origin=payload.origin,
        destination=payload.destination,
        status=payload.status,
        remarks=payload.remarks,
    )
    db.add(inspection)
    db.flush()

    for d in payload.drivers:
        db.add(Driver(inspection_id=inspection.id, **d.model_dump()))
    for p in payload.passengers:
        db.add(Passenger(inspection_id=inspection.id, **p.model_dump()))
    for doc in payload.documents:
        db.add(VehicleDocument(inspection_id=inspection.id, vehicle_id=vehicle.id, **doc.model_dump()))
    for record in payload.cash_goods:
        db.add(CashGoodsRecord(inspection_id=inspection.id, **record.model_dump()))

    log_action(db, user, "CREATE", "inspection", inspection.id, {"reference": inspection.reference_number}, request)
    log_activity(db, post.id, user.id, "INSPECTION", f"{inspection.reference_number} for {reg}")
    raise_alert(
        db,
        "New inspection",
        f"{inspection.reference_number} registered at {post.name} for {reg}.",
        "INFO",
        Role.SUPERVISORY_OFFICER,
        post.id,
    )
    db.commit()
    db.refresh(inspection)
    broadcast(
        "inspection_created",
        {
            "id": inspection.id,
            "reference_number": inspection.reference_number,
            "check_post_id": post.id,
            "check_post_name": post.name,
            "vehicle": reg,
            "status": inspection.status,
            "officer": user.full_name,
        },
        post.id,
    )
    row = db.query(Inspection).options(
        selectinload(Inspection.vehicle), selectinload(Inspection.check_post), selectinload(Inspection.officer),
        selectinload(Inspection.drivers), selectinload(Inspection.passengers), selectinload(Inspection.documents),
        selectinload(Inspection.cash_goods), selectinload(Inspection.violations),
    ).filter(Inspection.id == inspection.id).first()
    return _serialize(db, row, detail=True)


@router.patch("/{inspection_id}", response_model=InspectionDetail)
def update_inspection(
    inspection_id: int,
    payload: InspectionUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = db.get(Inspection, inspection_id)
    if not row:
        raise HTTPException(status_code=404, detail="Inspection not found")
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and row.check_post_id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    if user.role == Role.CHECKPOST_OFFICER and row.officer_id != user.id:
        raise HTTPException(status_code=403, detail="Only the recording officer may edit this inspection")
    if user.role == Role.SUPERVISORY_OFFICER and row.check_post_id not in (allowed or []):
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(row, key, value)
    log_action(db, user, "UPDATE", "inspection", row.id, data, request)
    db.commit()
    db.refresh(row)
    broadcast("inspection_updated", {"id": row.id, "reference_number": row.reference_number, "status": row.status}, row.check_post_id)
    return _serialize(db, row, detail=True)
