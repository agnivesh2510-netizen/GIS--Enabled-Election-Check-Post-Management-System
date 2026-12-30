from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.core.deps import admin_or_senior, get_current_user, require_roles
from app.core.security import hash_password
from app.database.session import get_db
from app.models.models import PoliceStation, Role, User
from app.schemas.schemas import Page, UserCreate, UserOut, UserUpdate
from app.services.audit import log_action

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=Page[UserOut])
def list_users(
    db: Session = Depends(get_db),
    user: User = Depends(admin_or_senior),
    role: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    if search:
        like = f"%{search.lower()}%"
        q = q.filter((User.full_name.ilike(like)) | (User.email.ilike(like)) | (User.badge_number.ilike(like)))
    total = q.count()
    rows = q.order_by(User.full_name).offset((page - 1) * page_size).limit(page_size).all()
    return Page[UserOut](items=[UserOut.model_validate(r) for r in rows], total=total, page=page, page_size=page_size)


@router.get("/officers", response_model=list[UserOut], summary="Assignable officers (any authenticated role)")
def list_officers(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (
        db.query(User)
        .filter(User.is_active.is_(True))
        .filter(User.role.in_([Role.SUPER_ADMIN, Role.SENIOR_OFFICER, Role.SUPERVISORY_OFFICER, Role.CHECKPOST_OFFICER]))
        .order_by(User.full_name)
        .all()
    )
    return [UserOut.model_validate(r) for r in rows]


@router.post("", response_model=UserOut, status_code=201)
def create_user(
    payload: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN)),
):
    if payload.role not in Role.ALL:
        raise HTTPException(status_code=400, detail="Unknown role")
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=409, detail="A user with this email already exists")
    if payload.police_station_id and not db.get(PoliceStation, payload.police_station_id):
        raise HTTPException(status_code=400, detail="Police station not found")
    created = User(
        email=payload.email.lower(),
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        badge_number=payload.badge_number,
        phone=payload.phone,
        rank=payload.rank,
        police_station_id=payload.police_station_id,
    )
    db.add(created)
    log_action(db, user, "CREATE", "user", None, {"email": created.email, "role": created.role}, request)
    db.commit()
    db.refresh(created)
    return created


@router.patch("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdate,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.SUPER_ADMIN)),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    data = payload.model_dump(exclude_unset=True)
    password = data.pop("password", None)
    if "role" in data and data["role"] not in Role.ALL:
        raise HTTPException(status_code=400, detail="Unknown role")
    if "email" in data and data["email"]:
        data["email"] = data["email"].strip().lower()
        clash = db.query(User).filter(User.email == data["email"], User.id != target.id).first()
        if clash:
            raise HTTPException(status_code=409, detail="Another account already uses that email")
    for key, value in data.items():
        setattr(target, key, value)
    if password:
        target.hashed_password = hash_password(password)
        target.token_version += 1
    log_action(db, user, "UPDATE", "user", target.id, {"fields": list(data.keys())}, request)
    db.commit()
    db.refresh(target)
    return target
