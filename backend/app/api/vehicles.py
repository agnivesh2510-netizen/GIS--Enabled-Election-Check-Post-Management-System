from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.models import Inspection, User, Vehicle
from app.schemas.schemas import Page, VehicleOut

router = APIRouter(prefix="/vehicles", tags=["Vehicles"])


@router.get("", response_model=Page[VehicleOut])
def list_vehicles(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    search: str | None = None,
    vehicle_type: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = db.query(Vehicle)
    if search:
        like = f"%{search.upper()}%"
        q = q.filter((Vehicle.registration_number.ilike(like)) | (Vehicle.owner_name.ilike(like)))
    if vehicle_type:
        q = q.filter(Vehicle.vehicle_type == vehicle_type.upper())
    total = q.count()
    rows = q.order_by(Vehicle.registration_number).offset((page - 1) * page_size).limit(page_size).all()
    counts = dict(db.query(Inspection.vehicle_id, func.count(Inspection.id)).group_by(Inspection.vehicle_id).all())
    items = []
    for row in rows:
        item = VehicleOut.model_validate(row)
        item.inspection_count = counts.get(row.id, 0)
        items.append(item)
    return Page[VehicleOut](items=items, total=total, page=page, page_size=page_size)


@router.get("/lookup/{registration_number}", response_model=VehicleOut)
def lookup_vehicle(registration_number: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    reg = registration_number.strip().upper()
    row = db.query(Vehicle).filter(Vehicle.registration_number == reg).first()
    if not row:
        raise HTTPException(status_code=404, detail="Vehicle not in the local register")
    item = VehicleOut.model_validate(row)
    item.inspection_count = db.query(func.count(Inspection.id)).filter(Inspection.vehicle_id == row.id).scalar() or 0
    return item
