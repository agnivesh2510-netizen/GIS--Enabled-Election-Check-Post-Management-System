from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import CashGoodsRecord, Inspection, Role, User
from app.schemas.schemas import CashGoodsApproval, CashGoodsIn, CashGoodsOut, Page
from app.services.audit import log_action
from app.services.notifications import broadcast, raise_alert

router = APIRouter(prefix="/cash-goods", tags=["Cash, goods and prohibited material"])

APPROVERS = {Role.SUPER_ADMIN, Role.SENIOR_OFFICER, Role.SUPERVISORY_OFFICER}


@router.get("", response_model=Page[CashGoodsOut])
def list_records(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    record_type: str | None = None,
    approval_status: str | None = None,
    detention_status: str | None = None,
    check_post_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = db.query(CashGoodsRecord).join(Inspection, Inspection.id == CashGoodsRecord.inspection_id)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter(Inspection.check_post_id.in_(allowed))
    if check_post_id:
        q = q.filter(Inspection.check_post_id == check_post_id)
    if record_type:
        q = q.filter(CashGoodsRecord.record_type == record_type.upper())
    if approval_status:
        q = q.filter(CashGoodsRecord.approval_status == approval_status.upper())
    if detention_status:
        q = q.filter(CashGoodsRecord.detention_status == detention_status.upper())
    total = q.count()
    rows = q.order_by(CashGoodsRecord.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return Page[CashGoodsOut](items=[CashGoodsOut.model_validate(r) for r in rows], total=total, page=page, page_size=page_size)


@router.post("/inspection/{inspection_id}", response_model=CashGoodsOut, status_code=201)
def add_record(
    inspection_id: int,
    payload: CashGoodsIn,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    inspection = db.get(Inspection, inspection_id)
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found")
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and inspection.check_post_id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    record = CashGoodsRecord(inspection_id=inspection.id, **payload.model_dump())
    if payload.record_type != "CASH":
        record.currency = "INR"
    db.add(record)
    log_action(db, user, "CREATE", "cash_goods", None, {"inspection": inspection.reference_number}, request)
    db.commit()
    db.refresh(record)
    if record.detention_status in ("DETAINED", "REFERRED"):
        raise_alert(
            db,
            "Detention needs approval",
            f"{record.record_type} record on {inspection.reference_number} is {record.detention_status}.",
            "WARNING",
            Role.SUPERVISORY_OFFICER,
            inspection.check_post_id,
        )
        db.commit()
        broadcast(
            "cash_goods_detained",
            {"id": record.id, "inspection_id": inspection.id, "type": record.record_type, "status": record.detention_status},
            inspection.check_post_id,
        )
    return record


@router.patch("/{record_id}/approval", response_model=CashGoodsOut)
def approve_record(
    record_id: int,
    payload: CashGoodsApproval,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role not in APPROVERS:
        raise HTTPException(status_code=403, detail="Supervisory approval is required for this action")
    record = db.get(CashGoodsRecord, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    inspection = db.get(Inspection, record.inspection_id)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and inspection and inspection.check_post_id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    record.approval_status = payload.approval_status
    record.approved_by_id = user.id if payload.approval_status != "PENDING" else None
    record.approved_at = datetime.now(timezone.utc) if payload.approval_status != "PENDING" else None
    if payload.remarks:
        record.remarks = payload.remarks
    log_action(db, user, "APPROVE", "cash_goods", record.id, {"status": record.approval_status}, request)
    db.commit()
    db.refresh(record)
    if inspection:
        broadcast(
            "cash_goods_approved",
            {"id": record.id, "inspection_id": inspection.id, "status": record.approval_status},
            inspection.check_post_id,
        )
    return record


@router.patch("/{record_id}/detention", response_model=CashGoodsOut)
def update_detention(
    record_id: int,
    payload: dict,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    status = str(payload.get("detention_status", "")).upper()
    if status not in {"NONE", "DETAINED", "REFERRED", "RELEASED"}:
        raise HTTPException(status_code=400, detail="Invalid detention status")
    record = db.get(CashGoodsRecord, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    inspection = db.get(Inspection, record.inspection_id)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and inspection and inspection.check_post_id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    record.detention_status = status
    if status in ("DETAINED", "REFERRED"):
        record.approval_status = "PENDING"
    log_action(db, user, "UPDATE", "cash_goods", record.id, {"detention_status": status}, request)
    db.commit()
    db.refresh(record)
    return record
