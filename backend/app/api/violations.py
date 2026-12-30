from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session, selectinload

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import Incident, Inspection, Role, User, Violation
from app.schemas.schemas import Page, ViolationCreate, ViolationOut, ViolationUpdate
from app.services.audit import log_action
from app.services.notifications import ALL_COMMAND_ROLES, broadcast, raise_alert

router = APIRouter(prefix="/violations", tags=["Violations"])

CATEGORIES = {
    "DOCUMENT_VIOLATION", "OVERLOADING", "CASH_CARRYING", "PROHIBITED_GOODS", "MODEL_CODE_VIOLATION",
    "SUSPICIOUS_MOVEMENT", "TRANSPORT_VIOLATION", "OTHER",
}
SEVERITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
STATUSES = {"REPORTED", "UNDER_REVIEW", "INVESTIGATION", "RESOLVED", "CLOSED"}


def serialize(v: Violation) -> ViolationOut:
    out = ViolationOut.model_validate(v)
    if v.inspection:
        out.inspection_reference = v.inspection.reference_number
        out.check_post_name = v.inspection.check_post.name if v.inspection.check_post else None
    out.assigned_officer_name = v.assigned_officer.full_name if v.assigned_officer else None
    out.reported_by_name = None
    out.incident_count = len(v.incidents)
    return out


def _query(db: Session):
    return db.query(Violation).options(
        selectinload(Violation.inspection).selectinload(Inspection.check_post),
        selectinload(Violation.assigned_officer),
        selectinload(Violation.incidents),
    )


@router.get("", response_model=Page[ViolationOut])
def list_violations(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    status: str | None = None,
    severity: str | None = None,
    category: str | None = None,
    check_post_id: int | None = None,
    assigned_officer_id: int | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = _query(db).join(Inspection, Inspection.id == Violation.inspection_id, isouter=True)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter(Inspection.check_post_id.in_(allowed))
    if check_post_id:
        q = q.filter(Inspection.check_post_id == check_post_id)
    if status:
        q = q.filter(Violation.status == status.upper())
    if severity:
        q = q.filter(Violation.severity == severity.upper())
    if category:
        q = q.filter(Violation.category == category.upper())
    if assigned_officer_id:
        q = q.filter(Violation.assigned_officer_id == assigned_officer_id)
    if search:
        like = f"%{search.lower()}%"
        q = q.filter((Violation.reference_number.ilike(like)) | (Violation.description.ilike(like)))
    total = q.count()
    rows = q.order_by(Violation.reported_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return Page[ViolationOut](items=[serialize(r) for r in rows], total=total, page=page, page_size=page_size)


@router.get("/{violation_id}", response_model=ViolationOut)
def get_violation(violation_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = _query(db).filter(Violation.id == violation_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Violation not found")
    return serialize(row)


@router.post("", response_model=ViolationOut, status_code=201)
def report_violation(
    payload: ViolationCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if payload.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Category must be one of {sorted(CATEGORIES)}")
    inspection = None
    if payload.inspection_id:
        inspection = db.get(Inspection, payload.inspection_id)
        if not inspection:
            raise HTTPException(status_code=404, detail="Inspection not found")
        allowed = visible_checkpost_ids(db, user)
        if allowed is not None and inspection.check_post_id not in allowed:
            raise HTTPException(status_code=403, detail="Not assigned to this check post")
    if user.role == Role.CHECKPOST_OFFICER and not inspection:
        raise HTTPException(status_code=403, detail="A violation must be linked to one of your inspections")

    violation = Violation(
        reference_number=f"VIO-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{db.query(Violation).count() + 1001}",
        inspection_id=payload.inspection_id,
        category=payload.category,
        description=payload.description,
        severity=payload.severity,
        status="REPORTED",
        assigned_officer_id=payload.assigned_officer_id,
        reported_by_id=user.id,
    )
    db.add(violation)
    log_action(db, user, "CREATE", "violation", None, {"category": payload.category}, request)
    if inspection:
        raise_alert(
            db,
            "New violation reported",
            f"{violation.category} ({violation.severity}) on {inspection.reference_number}.",
            "WARNING" if violation.severity in ("HIGH", "CRITICAL") else "INFO",
            Role.SUPERVISORY_OFFICER,
            inspection.check_post_id,
        )
    db.commit()
    db.refresh(violation)
    broadcast(
        "violation_created",
        {
            "id": violation.id,
            "reference_number": violation.reference_number,
            "category": violation.category,
            "severity": violation.severity,
            "check_post_id": inspection.check_post_id if inspection else None,
            "check_post_name": inspection.check_post.name if inspection and inspection.check_post else None,
        },
        inspection.check_post_id if inspection else None,
    )
    return serialize(_query(db).filter(Violation.id == violation.id).first())


@router.patch("/{violation_id}", response_model=ViolationOut)
def update_violation(
    violation_id: int,
    payload: ViolationUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = db.get(Violation, violation_id)
    if not row:
        raise HTTPException(status_code=404, detail="Violation not found")
    if row.inspection:
        allowed = visible_checkpost_ids(db, user)
        if allowed is not None and row.inspection.check_post_id not in allowed:
            raise HTTPException(status_code=403, detail="Not assigned to this check post")
    data = payload.model_dump(exclude_unset=True)
    if "status" in data:
        if data["status"] not in STATUSES:
            raise HTTPException(status_code=400, detail="Invalid status")
        if user.role == Role.CHECKPOST_OFFICER and data["status"] not in ("REPORTED", "UNDER_REVIEW"):
            raise HTTPException(status_code=403, detail="Only supervisory officers may move a violation past review")
        if data["status"] in ("RESOLVED", "CLOSED"):
            row.resolved_at = datetime.now(timezone.utc)
    if "assigned_officer_id" in data and user.role not in ALL_COMMAND_ROLES:
        raise HTTPException(status_code=403, detail="Only command roles may reassign a violation")
    if "severity" in data and data["severity"] not in SEVERITIES:
        raise HTTPException(status_code=400, detail="Invalid severity")
    for key, value in data.items():
        setattr(row, key, value)
    log_action(db, user, "UPDATE", "violation", row.id, data, request)
    db.commit()
    db.refresh(row)
    broadcast(
        "violation_updated",
        {"id": row.id, "reference_number": row.reference_number, "status": row.status, "severity": row.severity},
        row.inspection.check_post_id if row.inspection else None,
    )
    return serialize(_query(db).filter(Violation.id == row.id).first())
