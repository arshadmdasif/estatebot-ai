from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.core.config import get_settings
from app.db.session import get_db
from app.models.admin import AdminUser
from app.schemas.dashboard import SystemSettingsOut

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("", response_model=SystemSettingsOut)
def get_system_settings(
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    settings = get_settings()
    db_ok = False
    pgvector_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
        ext = db.execute(
            text("SELECT 1 FROM pg_extension WHERE extname = 'vector'")
        ).scalar_one_or_none()
        pgvector_ok = ext is not None
    except Exception:
        db_ok = False

    return SystemSettingsOut(
        app_name=settings.APP_NAME,
        app_env=settings.APP_ENV,
        groq_configured=settings.is_groq_configured,
        groq_model=settings.GROQ_MODEL,
        embedding_model=settings.EMBEDDING_MODEL,
        embedding_dimension=settings.EMBEDDING_DIMENSION,
        database_connected=db_ok,
        pgvector_enabled=pgvector_ok,
        max_upload_size_mb=settings.MAX_UPLOAD_SIZE_MB,
        cors_origins=settings.cors_origins_list,
    )
