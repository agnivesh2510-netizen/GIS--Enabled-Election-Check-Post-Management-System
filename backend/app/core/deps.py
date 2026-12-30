from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import decode_token
from app.database.session import get_db
from app.models.models import CheckPost, Role, User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

CREDENTIALS_ERROR = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not token:
        raise CREDENTIALS_ERROR
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        raise CREDENTIALS_ERROR
    user_id = payload.get("sub")
    if not user_id or not str(user_id).isdigit():
        raise CREDENTIALS_ERROR
    user = db.get(User, int(user_id))
    if not user:
        raise CREDENTIALS_ERROR
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is disabled")
    if int(payload.get("tv", -1)) != user.token_version:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired, please sign in again")
    return user


def require_roles(*roles: str):
    allowed = set(roles)

    def _guard(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role {user.role} is not permitted for this action",
            )
        return user

    return _guard


super_admin = require_roles(Role.SUPER_ADMIN)
admin_or_senior = require_roles(Role.SUPER_ADMIN, Role.SENIOR_OFFICER)
admin_senior_supervisory = require_roles(Role.SUPER_ADMIN, Role.SENIOR_OFFICER, Role.SUPERVISORY_OFFICER)


def assert_checkpost_scope(db: Session, user: User, check_post_id: int | None) -> None:
    """Check post officers may only touch their own check post."""
    if user.role != Role.CHECKPOST_OFFICER:
        return
    if check_post_id is None:
        raise HTTPException(status_code=403, detail="A check post is required for this role")
    post = db.get(CheckPost, check_post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Check post not found")
    station = user.police_station_id
    if station is None or post.assigned_station_id != station:
        raise HTTPException(status_code=403, detail="You are not assigned to this check post")


def visible_checkpost_ids(db: Session, user: User) -> list[int] | None:
    """None means every check post is visible."""
    if user.role in (Role.SUPER_ADMIN, Role.SENIOR_OFFICER):
        return None
    if user.role == Role.SUPERVISORY_OFFICER:
        if user.police_station_id is None:
            return []
        rows = db.query(CheckPost.id).filter(CheckPost.assigned_station_id == user.police_station_id).all()
        return [r[0] for r in rows]
    if user.police_station_id is None:
        return []
    rows = db.query(CheckPost.id).filter(CheckPost.assigned_station_id == user.police_station_id).all()
    return [r[0] for r in rows]
