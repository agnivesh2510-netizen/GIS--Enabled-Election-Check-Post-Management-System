from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, visible_checkpost_ids
from app.database.session import get_db
from app.models.models import Alert, Role, User
from app.schemas.schemas import AlertOut, Message

router = APIRouter(prefix="/alerts", tags=["Notifications"])


@router.get("", response_model=list[AlertOut])
def list_alerts(db: Session = Depends(get_db), user: User = Depends(get_current_user), limit: int = 30):
    q = db.query(Alert)
    if user.role != Role.SUPER_ADMIN:
        q = q.filter((Alert.role_scope.is_(None)) | (Alert.role_scope == user.role))
    allowed = visible_checkpost_ids(db, user)
    if allowed is not None:
        q = q.filter((Alert.check_post_id.is_(None)) | (Alert.check_post_id.in_(allowed)))
    rows = q.order_by(Alert.created_at.desc()).limit(limit).all()
    return [AlertOut.model_validate(r) for r in rows]


@router.patch("/{alert_id}/read", response_model=AlertOut)
def mark_read(alert_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_read = True
    db.commit()
    db.refresh(alert)
    return alert


@router.post("/read-all", response_model=Message)
def mark_all_read(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.query(Alert).filter(Alert.is_read.is_(False)).update({"is_read": True})
    db.commit()
    return Message(detail="All notifications marked as read")
