from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.models import CheckPost, PoliceStation, Role, User
from app.schemas.schemas import StationCreate, StationOut
from app.services.audit import log_action

router = APIRouter(prefix="/stations", tags=["Police stations"])


@router.get("", response_model=list[StationOut])
def list_stations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    counts = dict(db.query(CheckPost.assigned_station_id, func.count(CheckPost.id)).group_by(CheckPost.assigned_station_id).all())
    rows = db.query(PoliceStation).order_by(PoliceStation.name).all()
    out = []
    for row in rows:
        item = StationOut.model_validate(row)
        item.check_post_count = counts.get(row.id, 0)
        out.append(item)
    return out


@router.post("", response_model=StationOut, status_code=201)
def create_station(
    payload: StationCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN)),
):
    if db.query(PoliceStation).filter(PoliceStation.code == payload.code).first():
        raise HTTPException(status_code=409, detail="Station code already exists")
    station = PoliceStation(**payload.model_dump())
    db.add(station)
    log_action(db, user, "CREATE", "police_station", None, payload.model_dump(), request)
    db.commit()
    db.refresh(station)
    return station


@router.patch("/{station_id}", response_model=StationOut)
def update_station(
    station_id: int,
    payload: StationCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN)),
):
    station = db.get(PoliceStation, station_id)
    if not station:
        raise HTTPException(status_code=404, detail="Police station not found")
    for key, value in payload.model_dump().items():
        setattr(station, key, value)
    log_action(db, user, "UPDATE", "police_station", station.id, payload.model_dump(), request)
    db.commit()
    db.refresh(station)
    return station
