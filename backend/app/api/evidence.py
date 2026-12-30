import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import Evidence, Incident, Inspection, Role, User, Violation
from app.schemas.schemas import EvidenceOut, Page
from app.services.audit import log_action
from app.services.notifications import broadcast

router = APIRouter(prefix="/evidence", tags=["Evidence"])

EVIDENCE_TYPES = {"VEHICLE_PHOTO", "DOCUMENT", "INCIDENT", "OTHER"}


def _check_scope(db: Session, user: User, inspection_id: int | None, incident_id: int | None) -> int | None:
    """Returns the owning check post id, and enforces role scope."""
    allowed = visible_checkpost_ids(db, user)
    if inspection_id:
        inspection = db.get(Inspection, inspection_id)
        if not inspection:
            raise HTTPException(status_code=404, detail="Inspection not found")
        if allowed is not None and inspection.check_post_id not in allowed:
            raise HTTPException(status_code=403, detail="Not assigned to this check post")
        return inspection.check_post_id
    if incident_id:
        incident = db.get(Incident, incident_id)
        if not incident:
            raise HTTPException(status_code=404, detail="Incident not found")
        if allowed is not None:
            violation = db.get(Violation, incident.violation_id) if incident.violation_id else None
            inspection = db.get(Inspection, violation.inspection_id) if violation and violation.inspection_id else None
            if inspection and inspection.check_post_id not in allowed:
                raise HTTPException(status_code=403, detail="Not assigned to this incident")
            return inspection.check_post_id if inspection else None
    return None


@router.get("", response_model=Page[EvidenceOut])
def list_evidence(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    inspection_id: int | None = None,
    incident_id: int | None = None,
    evidence_type: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200),
):
    q = db.query(Evidence)
    if inspection_id:
        q = q.filter(Evidence.inspection_id == inspection_id)
    if incident_id:
        q = q.filter(Evidence.incident_id == incident_id)
    if evidence_type:
        q = q.filter(Evidence.evidence_type == evidence_type.upper())
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        visible_ids = [i.id for i in db.query(Inspection.id).filter(Inspection.check_post_id.in_(allowed)).all()]
        q = q.filter((Evidence.inspection_id.in_(visible_ids)) | (Evidence.inspection_id.is_(None)))
    total = q.count()
    rows = q.order_by(Evidence.uploaded_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    names = {u.id: u.full_name for u in db.query(User).all()}
    items = []
    for r in rows:
        item = EvidenceOut.model_validate(r)
        item.uploaded_by_name = names.get(r.uploaded_by_id)
        items.append(item)
    return Page[EvidenceOut](items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=EvidenceOut, status_code=201)
def upload_evidence(
    request: Request,
    file: UploadFile = File(...),
    evidence_type: str = Form("OTHER"),
    inspection_id: int | None = Form(None),
    incident_id: int | None = Form(None),
    violation_id: int | None = Form(None),
    description: str | None = Form(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if evidence_type.upper() not in EVIDENCE_TYPES:
        raise HTTPException(status_code=400, detail=f"Evidence type must be one of {sorted(EVIDENCE_TYPES)}")
    if not inspection_id and not incident_id:
        raise HTTPException(status_code=400, detail="Evidence must be linked to an inspection or an incident")
    check_post_id = _check_scope(db, user, inspection_id, incident_id)

    content_type = (file.content_type or "").lower()
    if content_type not in settings.allowed_upload_types:
        raise HTTPException(status_code=415, detail=f"Unsupported file type {content_type or 'unknown'}")
    blob = file.file.read()
    if len(blob) == 0:
        raise HTTPException(status_code=400, detail="File is empty")
    if len(blob) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds the 10 MB limit")

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    suffix = Path(file.filename or "upload").suffix.lower()[:10]
    stored_name = f"{uuid.uuid4().hex}{suffix}"
    (upload_dir / stored_name).write_bytes(blob)

    record = Evidence(
        inspection_id=inspection_id,
        incident_id=incident_id,
        violation_id=violation_id,
        evidence_type=evidence_type.upper(),
        original_name=(file.filename or "upload")[:255],
        stored_name=stored_name,
        content_type=content_type,
        size_bytes=len(blob),
        description=description,
        uploaded_by_id=user.id,
    )
    db.add(record)
    log_action(db, user, "UPLOAD", "evidence", None, {"name": record.original_name, "bytes": len(blob)}, request)
    db.commit()
    db.refresh(record)
    broadcast(
        "evidence_uploaded",
        {"id": record.id, "inspection_id": inspection_id, "incident_id": incident_id, "type": record.evidence_type},
        check_post_id,
    )
    out = EvidenceOut.model_validate(record)
    out.uploaded_by_name = user.full_name
    return out


@router.get("/{evidence_id}/file", summary="Download evidence (authorised users only)")
def download_evidence(evidence_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    record = db.get(Evidence, evidence_id)
    if not record:
        raise HTTPException(status_code=404, detail="Evidence not found")
    _check_scope(db, user, record.inspection_id, record.incident_id)
    if user.role == Role.CHECKPOST_OFFICER:
        allowed = visible_checkpost_ids(db, user) or []
        if record.inspection_id:
            inspection = db.get(Inspection, record.inspection_id)
            if not inspection or inspection.check_post_id not in allowed:
                raise HTTPException(status_code=403, detail="Not permitted to view this evidence")
    path = Path(settings.UPLOAD_DIR) / record.stored_name
    if not path.exists():
        raise HTTPException(status_code=410, detail="Stored file is missing on the server")
    return FileResponse(path, media_type=record.content_type, filename=record.original_name)


@router.delete("/{evidence_id}", status_code=204)
def delete_evidence(evidence_id: int, request: Request, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    record = db.get(Evidence, evidence_id)
    if not record:
        raise HTTPException(status_code=404, detail="Evidence not found")
    if user.role not in (Role.SUPER_ADMIN, Role.SENIOR_OFFICER) and record.uploaded_by_id != user.id:
        raise HTTPException(status_code=403, detail="Only the uploader or a senior officer may delete evidence")
    try:
        os.remove(Path(settings.UPLOAD_DIR) / record.stored_name)
    except FileNotFoundError:
        pass
    log_action(db, user, "DELETE", "evidence", record.id, {"name": record.original_name}, request)
    db.delete(record)
    db.commit()
    return None
