from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import Driver, Inspection, Passenger, User, Vehicle

router = APIRouter(prefix="/people", tags=["Drivers and passengers"])


def _scope(q, db: Session, user: User):
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter(Inspection.check_post_id.in_(allowed))
    return q


@router.get("/drivers")
def list_drivers(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    search: str | None = None,
    verification_status: str | None = None,
    limit: int = Query(100, ge=1, le=300),
):
    q = (
        db.query(Driver, Inspection, Vehicle, User.full_name)
        .join(Inspection, Inspection.id == Driver.inspection_id)
        .join(Vehicle, Vehicle.id == Inspection.vehicle_id)
        .join(User, User.id == Inspection.officer_id, isouter=True)
    )
    q = _scope(q, db, user)
    if search:
        like = f"%{search}%"
        q = q.filter((Driver.full_name.ilike(like)) | (Driver.licence_number.ilike(like)) | (Vehicle.registration_number.ilike(like)))
    if verification_status:
        q = q.filter(Driver.verification_status == verification_status.upper())
    rows = q.order_by(Driver.id.desc()).limit(limit).all()
    return [
        {
            "id": driver.id,
            "full_name": driver.full_name,
            "licence_number": driver.licence_number,
            "licence_type": driver.licence_type,
            "licence_expiry": driver.licence_expiry,
            "phone": driver.phone,
            "address": driver.address,
            "verification_status": driver.verification_status,
            "inspection_id": inspection.id,
            "inspection_reference": inspection.reference_number,
            "check_post_name": inspection.check_post.name if inspection.check_post else None,
            "vehicle": vehicle.registration_number,
            "inspected_at": inspection.inspected_at,
            "officer_name": officer_name,
        }
        for driver, inspection, vehicle, officer_name in rows
    ]


@router.get("/passengers")
def list_passengers(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    search: str | None = None,
    verification_status: str | None = None,
    limit: int = Query(100, ge=1, le=300),
):
    q = (
        db.query(Passenger, Inspection, Vehicle)
        .join(Inspection, Inspection.id == Passenger.inspection_id)
        .join(Vehicle, Vehicle.id == Inspection.vehicle_id)
    )
    q = _scope(q, db, user)
    if search:
        like = f"%{search}%"
        q = q.filter((Passenger.full_name.ilike(like)) | (Vehicle.registration_number.ilike(like)))
    if verification_status:
        q = q.filter(Passenger.verification_status == verification_status.upper())
    rows = q.order_by(Passenger.id.desc()).limit(limit).all()
    return [
        {
            "id": passenger.id,
            "full_name": passenger.full_name,
            "id_type": passenger.id_type,
            "id_number": passenger.id_number,
            "phone": passenger.phone,
            "seat_number": passenger.seat_number,
            "verification_status": passenger.verification_status,
            "inspection_id": inspection.id,
            "inspection_reference": inspection.reference_number,
            "check_post_name": inspection.check_post.name if inspection.check_post else None,
            "vehicle": vehicle.registration_number,
            "inspected_at": inspection.inspected_at,
        }
        for passenger, inspection, vehicle in rows
    ]
