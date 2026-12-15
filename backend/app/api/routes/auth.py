from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.db.session import get_db
from app.models.admin import AdminUser
from app.schemas.auth import (
    AdminProfileUpdateRequest,
    AdminUpdatePasswordRequest,
    AdminUserOut,
    LoginRequest,
    TokenResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user, token = AuthService.authenticate_admin(db, payload.email, payload.password)
    return TokenResponse(access_token=token, user=AdminUserOut.model_validate(user))


@router.get("/me", response_model=AdminUserOut)
def get_me(current_admin: AdminUser = Depends(get_current_admin)):
    return AdminUserOut.model_validate(current_admin)


@router.patch("/profile", response_model=AdminUserOut)
def update_profile(
    payload: AdminProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin),
):
    if payload.full_name is not None:
        current_admin.full_name = payload.full_name.strip()
        db.commit()
        db.refresh(current_admin)
    return AdminUserOut.model_validate(current_admin)


@router.patch("/password")
def change_password(
    payload: AdminUpdatePasswordRequest,
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin),
):
    AuthService.update_password(db, current_admin, payload.current_password, payload.new_password)
    return {"message": "Password updated successfully."}
