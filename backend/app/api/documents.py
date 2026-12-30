from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import Inspection, Role, User, VehicleDocument
from app.schemas.schemas import DocumentIn, DocumentOut, DocumentVerify, Page
from app.services.audit import log_action
from app.services.notifications import broadcast, raise_alert

router = APIRouter(prefix="/documents", tags=["Document verification"])

DOC_TYPES = {"LICENCE", "RC", "INSURANCE", "PERMIT", "POLLUTION", "OTHER"}
VERIFIERS = {Role.SUPER_ADMIN, Role.SENIOR_OFFICER, Role.SUPERVISORY_OFFICER}


def _serialize(doc: VehicleDocument) -> DocumentOut:
    out = DocumentOut.model_validate(doc)
    out.verified_by_name = doc.verified_by.full_name if doc.verified_by else None
    return out


@router.get("", response_model=Page[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    status: str | None = None,
    document_type: str | None = None,
    check_post_id: int | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = db.query(VehicleDocument).join(Inspection, Inspection.id == VehicleDocument.inspection_id)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter(Inspection.check_post_id.in_(allowed))
    if check_post_id:
        q = q.filter(Inspection.check_post_id == check_post_id)
    if status:
        q = q.filter(VehicleDocument.status == status.upper())
    if document_type:
        q = q.filter(VehicleDocument.document_type == document_type.upper())
    if search:
        like = f"%{search.upper()}%"
        q = q.filter(
            (VehicleDocument.document_number.ilike(like))
            | (Inspection.reference_number.ilike(like))
        )
    total = q.count()
    rows = q.order_by(VehicleDocument.id.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return Page[DocumentOut](items=[_serialize(r) for r in rows], total=total, page=page, page_size=page_size)


@router.post("/inspection/{inspection_id}", response_model=DocumentOut, status_code=201)
def add_document(
    inspection_id: int,
    payload: DocumentIn,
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
    if payload.document_type.upper() not in DOC_TYPES:
        raise HTTPException(status_code=400, detail=f"Document type must be one of {sorted(DOC_TYPES)}")
    doc = VehicleDocument(
        inspection_id=inspection.id,
        vehicle_id=inspection.vehicle_id,
        **{**payload.model_dump(), "document_type": payload.document_type.upper()},
    )
    db.add(doc)
    log_action(db, user, "CREATE", "vehicle_document", None, {"inspection": inspection.reference_number}, request)
    db.commit()
    db.refresh(doc)
    return _serialize(doc)


@router.patch("/{document_id}/verify", response_model=DocumentOut, summary="Manual verification (authorised officers only)")
def verify_document(
    document_id: int,
    payload: DocumentVerify,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role not in VERIFIERS:
        raise HTTPException(status_code=403, detail="Only supervisory or senior officers may verify documents manually")
    doc = db.query(VehicleDocument).filter(VehicleDocument.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    inspection = db.get(Inspection, doc.inspection_id)
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None and inspection and inspection.check_post_id not in allowed:
        raise HTTPException(status_code=403, detail="Not assigned to this check post")
    doc.status = payload.status
    doc.remarks = payload.remarks if payload.remarks is not None else doc.remarks
    doc.verified_by_id = user.id
    doc.verified_at = datetime.now(timezone.utc)
    if payload.status == "VERIFIED" and doc.expiry_date and doc.expiry_date < date.today():
        doc.status = "EXPIRED"
        doc.remarks = "Marked expired: expiry date has passed."
    log_action(db, user, "VERIFY", "vehicle_document", doc.id, {"status": doc.status}, request)
    db.commit()
    db.refresh(doc)
    if inspection:
        broadcast(
            "document_verified",
            {"id": doc.id, "inspection_id": inspection.id, "status": doc.status, "type": doc.document_type},
            inspection.check_post_id,
        )
        raise_alert(
            db,
            "Document verification",
            f"{doc.document_type} for {inspection.reference_number} is {doc.status}.",
            "INFO" if doc.status == "VERIFIED" else "WARNING",
            Role.SUPERVISORY_OFFICER,
            inspection.check_post_id,
        )
        db.commit()
    return _serialize(doc)
