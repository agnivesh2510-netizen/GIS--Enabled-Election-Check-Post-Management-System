from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import (
    CheckPost, CheckPostActivity, Incident, Inspection, PoliceStation, Role, User, Violation,
)
from app.schemas.schemas import CheckPostCreate, CheckPostOut, CheckPostUpdate, Page
from app.services.audit import log_action
from app.services.notifications import ALL_COMMAND_ROLES, broadcast, log_activity, raise_alert

router = APIRouter(prefix="/check-posts", tags=["Check posts (GIS)"])

STATUSES = {"ACTIVE", "INACTIVE", "MAINTENANCE", "SEASONAL"}


def _stats(db: Session) -> tuple[dict, dict, dict, dict, dict]:
    insp = dict(db.query(Inspection.check_post_id, func.count(Inspection.id)).group_by(Inspection.check_post_id).all())
    last = dict(db.query(Inspection.check_post_id, func.max(Inspection.inspected_at)).group_by(Inspection.check_post_id).all())
    vio = dict(
        db.query(Inspection.check_post_id, func.count(Violation.id))
        .join(Violation, Violation.inspection_id == Inspection.id)
        .group_by(Inspection.check_post_id)
        .all()
    )
    open_inc = dict(
        db.query(Inspection.check_post_id, func.count(Incident.id))
        .join(Violation, Violation.inspection_id == Inspection.id)
        .join(Incident, Incident.violation_id == Violation.id)
        .filter(Incident.status != "CLOSED")
        .group_by(Inspection.check_post_id)
        .all()
    )
    officers: dict[int, str] = {}
    rows = (
        db.query(User.police_station_id, User.full_name)
        .filter(User.role == Role.CHECKPOST_OFFICER, User.is_active.is_(True))
        .order_by(User.full_name)
        .all()
    )
    for station_id, name in rows:
        officers.setdefault(station_id, name)
    return insp, last, vio, open_inc, officers


def _serialize(post: CheckPost, stats, station_names: dict[int, str]) -> CheckPostOut:
    insp, last, vio, open_inc, officers = stats
    item = CheckPostOut.model_validate(post)
    item.station_name = station_names.get(post.assigned_station_id) if post.assigned_station_id else None
    item.officer_name = officers.get(post.assigned_station_id) if post.assigned_station_id else None
    item.inspection_count = insp.get(post.id, 0)
    item.violation_count = vio.get(post.id, 0)
    item.open_incident_count = open_inc.get(post.id, 0)
    item.last_inspection_at = last.get(post.id)
    return item


@router.get("", response_model=Page[CheckPostOut])
def list_check_posts(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    status: str | None = Query(None, alias="status"),
    station_id: int | None = None,
    jurisdiction: str | None = None,
    category: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=200),
):
    q = db.query(CheckPost)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter(CheckPost.id.in_(allowed))
    if status:
        q = q.filter(CheckPost.operational_status == status.upper())
    if station_id:
        q = q.filter(CheckPost.assigned_station_id == station_id)
    if jurisdiction:
        q = q.filter(CheckPost.jurisdiction.ilike(f"%{jurisdiction}%"))
    if category:
        q = q.filter(CheckPost.category == category.upper())
    if search:
        like = f"%{search.lower()}%"
        q = q.filter((CheckPost.name.ilike(like)) | (CheckPost.code.ilike(like)))
    total = q.count()
    rows = q.order_by(CheckPost.name).offset((page - 1) * page_size).limit(page_size).all()
    stats = _stats(db)
    station_names = {s.id: s.name for s in db.query(PoliceStation).all()}
    return Page[CheckPostOut](
        items=[_serialize(r, stats, station_names) for r in rows], total=total, page=page, page_size=page_size
    )


@router.get("/nearby", response_model=list[CheckPostOut], summary="PostGIS proximity search")
def nearby(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    radius_km: float = Query(10, gt=0, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    point = func.ST_SetSRID(func.ST_MakePoint(longitude, latitude), 4326)
    distance = func.ST_Distance(func.geography(CheckPost.geom), func.geography(point))
    rows = (
        db.query(CheckPost, distance.label("distance_m"))
        .filter(func.ST_DWithin(func.geography(CheckPost.geom), func.geography(point), radius_km * 1000))
        .order_by(distance)
        .all()
    )
    stats = _stats(db)
    station_names = {s.id: s.name for s in db.query(PoliceStation).all()}
    out = []
    for post, distance_m in rows:
        item = _serialize(post, stats, station_names)
        item.jurisdiction = f"{item.jurisdiction or ''} | {round(distance_m / 1000, 2)} km away".strip(" |")
        out.append(item)
    return out


@router.get("/{post_id}", response_model=CheckPostOut)
def get_check_post(post_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    post = db.get(CheckPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Check post not found")
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and post.id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    stats = _stats(db)
    station_names = {s.id: s.name for s in db.query(PoliceStation).all()}
    return _serialize(post, stats, station_names)


@router.get("/{post_id}/activity")
def check_post_activity(post_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not db.get(CheckPost, post_id):
        raise HTTPException(status_code=404, detail="Check post not found")
    rows = (
        db.query(CheckPostActivity)
        .filter(CheckPostActivity.check_post_id == post_id)
        .order_by(CheckPostActivity.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": r.id,
            "activity_type": r.activity_type,
            "description": r.description,
            "created_at": r.created_at,
        }
        for r in rows
    ]


def _apply_geom(post: CheckPost) -> None:
    post.geom = f"SRID=4326;POINT({post.longitude} {post.latitude})"


@router.post("", response_model=CheckPostOut, status_code=201)
def create_check_post(
    payload: CheckPostCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN)),
):
    if payload.operational_status not in STATUSES:
        raise HTTPException(status_code=400, detail="Invalid operational status")
    if db.query(CheckPost).filter(CheckPost.code == payload.code).first():
        raise HTTPException(status_code=409, detail="Check post code already exists")
    post = CheckPost(**payload.model_dump())
    _apply_geom(post)
    db.add(post)
    log_action(db, user, "CREATE", "check_post", None, {"code": post.code, "name": post.name}, request)
    db.flush()
    log_activity(db, post.id, user.id, "CHECK_POST_CREATED", f"Check post {post.name} created")
    raise_alert(db, "Check post created", f"{post.name} ({post.code}) added to the district map.", "INFO", Role.SENIOR_OFFICER, post.id)
    db.commit()
    db.refresh(post)
    broadcast("checkpost_created", {"id": post.id, "name": post.name, "status": post.operational_status}, post.id)
    stats = _stats(db)
    station_names = {s.id: s.name for s in db.query(PoliceStation).all()}
    return _serialize(post, stats, station_names)


@router.patch("/{post_id}", response_model=CheckPostOut)
def update_check_post(
    post_id: int,
    payload: CheckPostUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN, Role.SENIOR_OFFICER)),
):
    post = db.get(CheckPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Check post not found")
    data = payload.model_dump(exclude_unset=True)
    if "operational_status" in data and data["operational_status"] not in STATUSES:
        raise HTTPException(status_code=400, detail="Invalid operational status")
    if user.role == Role.SENIOR_OFFICER:
        # Senior officers may change operational state, not the master record.
        data = {k: v for k, v in data.items() if k == "operational_status"}
        if not data:
            raise HTTPException(status_code=403, detail="Senior officers may only change operational status")
    old_status = post.operational_status
    for key, value in data.items():
        setattr(post, key, value)
    if "latitude" in data or "longitude" in data:
        _apply_geom(post)
    log_action(db, user, "UPDATE", "check_post", post.id, data, request)
    if "operational_status" in data and data["operational_status"] != old_status:
        log_activity(db, post.id, user.id, "STATUS_CHANGE", f"{old_status} -> {data['operational_status']}")
        raise_alert(
            db,
            "Check post status changed",
            f"{post.name} is now {post.operational_status}.",
            "WARNING" if post.operational_status != "ACTIVE" else "INFO",
            None,
            post.id,
        )
        db.commit()
        broadcast(
            "checkpost_status_changed",
            {"id": post.id, "name": post.name, "status": post.operational_status, "previous": old_status},
            post.id,
        )
    else:
        db.commit()
    db.refresh(post)
    stats = _stats(db)
    station_names = {s.id: s.name for s in db.query(PoliceStation).all()}
    return _serialize(post, stats, station_names)
