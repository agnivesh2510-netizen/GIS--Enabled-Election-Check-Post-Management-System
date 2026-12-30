from sqlalchemy.orm import Session

from app.models.models import Alert, CheckPostActivity, Role
from app.websocket.manager import manager


def raise_alert(
    db: Session,
    title: str,
    message: str,
    severity: str = "INFO",
    role_scope: str | None = None,
    check_post_id: int | None = None,
) -> Alert:
    alert = Alert(
        title=title,
        message=message,
        severity=severity,
        role_scope=role_scope,
        check_post_id=check_post_id,
    )
    db.add(alert)
    return alert


def log_activity(db: Session, check_post_id: int, user_id: int | None, activity_type: str, description: str | None = None) -> None:
    db.add(
        CheckPostActivity(
            check_post_id=check_post_id,
            user_id=user_id,
            activity_type=activity_type,
            description=description,
        )
    )


def broadcast(event_type: str, data: dict, check_post_id: int | None = None, roles: list[str] | None = None) -> None:
    manager.publish(event_type, data, roles=roles, check_post_id=check_post_id)


ALL_COMMAND_ROLES = [Role.SUPER_ADMIN, Role.SENIOR_OFFICER, Role.SUPERVISORY_OFFICER]
