from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import require_roles
from app.database.session import get_db
from app.models.models import AuditLog, Role, User
from app.schemas.schemas import AuditOut, Page

router = APIRouter(prefix="/audit-logs", tags=["Audit"])


@router.get("", response_model=Page[AuditOut])
def list_audit(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN)),
    action: str | None = None,
    entity_type: str | None = None,
    user_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
):
    q = db.query(AuditLog)
    if action:
        q = q.filter(AuditLog.action == action.upper())
    if entity_type:
        q = q.filter(AuditLog.entity_type == entity_type)
    if user_id:
        q = q.filter(AuditLog.user_id == user_id)
    total = q.count()
    rows = q.order_by(AuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    names = {u.id: u.full_name for u in db.query(User).all()}
    items = []
    for r in rows:
        item = AuditOut.model_validate(r)
        item.user_name = names.get(r.user_id)
        items.append(item)
    return Page[AuditOut](items=items, total=total, page=page, page_size=page_size)
