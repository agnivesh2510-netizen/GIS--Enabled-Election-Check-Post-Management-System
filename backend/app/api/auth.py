from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.database.session import get_db
from app.models.models import User
from app.schemas.schemas import LoginRequest, Message, Token, UserOut
from app.services.audit import log_action

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _issue(db: Session, user: User) -> Token:
    return Token(
        access_token=create_access_token(user.id, user.role, user.token_version),
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=Token, summary="Sign in and receive a JWT")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)) -> Token:
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        log_action(db, None, "LOGIN_FAILED", "user", payload.email, {"email": payload.email}, request)
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is disabled")
    log_action(db, user, "LOGIN", "user", user.id, {"role": user.role}, request)
    db.commit()
    return _issue(db, user)


@router.post("/token", response_model=Token, include_in_schema=False)
def token_form(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> Token:
    user = db.query(User).filter(User.email == form.username.lower()).first()
    if not user or not verify_password(form.password, user.hashed_password) or not user.is_active:
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return _issue(db, user)


@router.get("/me", response_model=UserOut, summary="Current authenticated user")
def me(user: User = Depends(get_current_user)) -> User:
    return user


@router.post("/logout-all", response_model=Message, summary="Invalidate every issued token for this user")
def logout_all(request: Request, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> Message:
    user.token_version += 1
    log_action(db, user, "LOGOUT_ALL", "user", user.id, None, request)
    db.commit()
    return Message(detail="All sessions invalidated. Sign in again on each device.")


@router.post("/change-password", response_model=Message)
def change_password(
    payload: dict,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Message:
    current = str(payload.get("current_password", ""))
    new = str(payload.get("new_password", ""))
    if not verify_password(current, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(new) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    user.hashed_password = hash_password(new)
    user.token_version += 1
    log_action(db, user, "CHANGE_PASSWORD", "user", user.id, None, request)
    db.commit()
    return Message(detail="Password changed. Other sessions have been signed out.")
