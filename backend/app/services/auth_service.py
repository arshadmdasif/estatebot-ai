from typing import Optional
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.admin import AdminUser


class AuthService:
    @staticmethod
    def authenticate_admin(db: Session, email: str, password: str) -> tuple[AdminUser, str]:
        user = db.execute(
            select(AdminUser).where(AdminUser.email == email.lower().strip())
        ).scalar_one_or_none()
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This admin account is inactive.",
            )
        token = create_access_token(
            subject=str(user.id),
            extra_claims={"email": user.email, "role": user.role},
        )
        return user, token

    @staticmethod
    def get_admin_by_id(db: Session, admin_id: uuid.UUID) -> Optional[AdminUser]:
        return db.get(AdminUser, admin_id)

    @staticmethod
    def update_password(
        db: Session, user: AdminUser, current_password: str, new_password: str
    ) -> None:
        if not verify_password(current_password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )
        user.hashed_password = hash_password(new_password)
        db.commit()
        db.refresh(user)
