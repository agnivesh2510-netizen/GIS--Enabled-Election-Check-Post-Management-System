from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session, selectinload

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import Incident, IncidentHistory, Inspection, Role, User, Violation
from app.schemas.schemas import IncidentCreate, IncidentHistoryOut, IncidentOut, IncidentUpdate, Page
from app.services.audit import log_action
from app.services.notifications import ALL_COMMAND_ROLES, broadcast, raise_alert

router = APIRouter(prefix="/incidents", tags=["Incident management"])


def serialize(row: Incident) -> IncidentOut:
    out = IncidentOut.model_validate(row)
    out.violation_reference = row.violation.reference_number if row.violation else None
    out.investigating_officer_name = row.investigating_officer.full_name if row.investigating_officer else None
    history = []
    for h in row.history:
        item = IncidentHistoryOut.model_validate(h)
        item.actor_name = h.actor.full_name if h.actor else None
        history.append(item)
    out.history = history
    return out


def _query(db: Session):
    return db.query(Incident).options(
        selectinload(Incident.violation),
        selectinload(Incident.investigating_officer),
        selectinload(Incident.history).selectinload(IncidentHistory.actor),
    )


@router.get("", response_model=Page[IncidentOut])
def list_incidents(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    status: str | None = None,
    officer_id: int | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = _query(db)
    if user.role in (Role.CHECKPOST_OFFICER, Role.SUPERVISORY_OFFICER):
        allowed = visible_checkpost_ids(db, user) or []
        q = q.join(Violation, Violation.id == Incident.violation_id, isouter=True).join(
            Inspection, Inspection.id == Violation.inspection_id, isouter=True
        ).filter(Inspection.check_post_id.in_(allowed))
    if status:
        q = q.filter(Incident.status == status.upper())
    if officer_id:
        q = q.filter(Incident.investigating_officer_id == officer_id)
    if search:
        like = f"%{search.lower()}%"
        q = q.filter((Incident.reference_number.ilike(like)) | (Incident.title.ilike(like)))
    total = q.count()
    rows = q.order_by(Incident.opened_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return Page[IncidentOut](items=[serialize(r) for r in rows], total=total, page=page, page_size=page_size)


@router.get("/{incident_id}", response_model=IncidentOut)
def get_incident(incident_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = _query(db).filter(Incident.id == incident_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Incident not found")
    return serialize(row)


@router.post("", response_model=IncidentOut, status_code=201)
def create_incident(
    payload: IncidentCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role not in ALL_COMMAND_ROLES:
        raise HTTPException(status_code=403, detail="Only command roles may open an incident")
    violation = None
    if payload.violation_id:
        violation = db.get(Violation, payload.violation_id)
        if not violation:
            raise HTTPException(status_code=404, detail="Violation not found")
    incident = Incident(
        reference_number=f"INC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{db.query(Incident).count() + 501}",
        violation_id=payload.violation_id,
        title=payload.title,
        description=payload.description,
        investigating_officer_id=payload.investigating_officer_id,
        status=payload.status,
    )
    db.add(incident)
    db.flush()
    db.add(IncidentHistory(incident_id=incident.id, status=payload.status, note="Incident opened", actor_id=user.id))
    log_action(db, user, "CREATE", "incident", incident.id, {"title": payload.title}, request)
    raise_alert(db, "Incident opened", f"{incident.reference_number}: {incident.title}", "WARNING", Role.SENIOR_OFFICER)
    db.commit()
    db.refresh(incident)
    broadcast(
        "incident_created",
        {"id": incident.id, "reference_number": incident.reference_number, "title": incident.title, "status": incident.status},
    )
    return serialize(_query(db).filter(Incident.id == incident.id).first())


@router.patch("/{incident_id}", response_model=IncidentOut)
def update_incident(
    incident_id: int,
    payload: IncidentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = db.get(Incident, incident_id)
    if not row:
        raise HTTPException(status_code=404, detail="Incident not found")
    if user.role not in ALL_COMMAND_ROLES:
        raise HTTPException(status_code=403, detail="Only command roles may update an incident")
    data = payload.model_dump(exclude_unset=True)
    note = data.pop("note", None)
    previous_status = row.status
    for key, value in data.items():
        setattr(row, key, value)
    if row.status == "CLOSED" and not row.closed_at:
        row.closed_at = datetime.now(timezone.utc)
    if row.status != "CLOSED":
        row.closed_at = None
    if note or row.status != previous_status:
        db.add(
            IncidentHistory(
                incident_id=row.id,
                status=row.status,
                note=note or f"Status changed to {row.status}",
                actor_id=user.id,
            )
        )
    log_action(db, user, "UPDATE", "incident", row.id, data, request)
    db.commit()
    db.refresh(row)
    broadcast(
        "incident_updated",
        {"id": row.id, "reference_number": row.reference_number, "status": row.status, "title": row.title},
    )
    return serialize(_query(db).filter(Incident.id == row.id).first())
