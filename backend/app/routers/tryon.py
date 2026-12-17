import shutil
from datetime import timedelta
from pathlib import Path

import jwt
from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.config import settings
from app.database import SessionLocal, get_db
from app.models import Garment, TryOnJob, User, utc_now
from app.schemas import TryOnCreateResponse, TryOnJobOut
from app.services.image_security import save_validated_image
from vton.inference import VTONInferenceError, run_tryon

router = APIRouter(prefix="/api/tryon", tags=["Try-On"])
optional_bearer = HTTPBearer(auto_error=False)


def _get_user_header_or_query(
    credentials: HTTPAuthorizationCredentials | None = Depends(optional_bearer),
    token: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> User:
    raw_token = credentials.credentials if credentials else token
    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")
    try:
        payload = jwt.decode(raw_token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        user = db.get(User, int(payload["sub"]))
    except (jwt.PyJWTError, KeyError, ValueError):
        user = None
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token.")
    return user


def _to_job_out(job: TryOnJob) -> TryOnJobOut:
    return TryOnJobOut(
        id=job.id,
        garment_id=job.garment_id,
        status=job.status,
        stage_message=job.stage_message,
        error_message=job.error_message,
        result_url=f"/api/tryon/{job.id}/result" if job.status == "COMPLETED" and job.result_image_path else None,
        person_url=f"/api/tryon/{job.id}/person",
        created_at=job.created_at,
        expires_at=job.expires_at,
    )


def _enforce_rate_limit(db: Session, user_id: int, max_jobs: int = 10, window_minutes: int = 15) -> None:
    cutoff = utc_now() - timedelta(minutes=window_minutes)
    recent_count = db.scalar(
        select(func.count(TryOnJob.id)).where(TryOnJob.user_id == user_id, TryOnJob.created_at >= cutoff)
    ) or 0
    if recent_count >= max_jobs:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded: max {max_jobs} try-on jobs per {window_minutes} minutes.",
            headers={"Retry-After": str(window_minutes * 60)},
        )


def _execute_tryon_job(job_id: str) -> None:
    """Background worker calling Step 1 run_tryon()."""
    with SessionLocal() as db:
        job = db.get(TryOnJob, job_id)
        if not job:
            return
        garment = db.get(Garment, job.garment_id)
        if not garment:
            job.status = "FAILED"
            job.stage_message = "Garment no longer exists"
            job.error_message = "Garment not found"
            db.commit()
            return

        job.status = "PROCESSING"
        job.stage_message = "Generating AI outfit overlay via Hugging Face..."
        db.commit()

        garment_img = garment.clean_image_path or garment.image_path
        out_path = settings.storage_path / "results" / f"{job.id}.png"

        try:
            saved_out = run_tryon(
                person_img_path=job.person_image_path,
                garment_img_path=garment_img,
                garment_des=garment.vton_description,
                output_path=str(out_path),
            )
            job.result_image_path = saved_out
            job.status = "COMPLETED"
            job.stage_message = "Virtual try-on ready!"
        except (VTONInferenceError, FileNotFoundError, Exception) as exc:
            job.status = "FAILED"
            job.stage_message = "AI generation failed"
            job.error_message = str(exc)

        db.commit()


@router.post("", response_model=TryOnCreateResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_tryon_job(
    background_tasks: BackgroundTasks,
    garment_id: int = Form(...),
    consent_accepted: bool = Form(...),
    person_image: UploadFile | None = File(default=None),
    base_job_id: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not consent_accepted:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Privacy consent is required.")

    _enforce_rate_limit(db, current_user.id)

    garment = db.get(Garment, garment_id)
    if not garment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")

    if person_image is not None:
        person_path = await save_validated_image(person_image, "uploads")
    elif base_job_id:
        prev_job = db.get(TryOnJob, base_job_id)
        if not prev_job or prev_job.user_id != current_user.id or not prev_job.result_image_path:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid base try-on job.")
        uploads_dir = settings.storage_path / "uploads"
        uploads_dir.mkdir(parents=True, exist_ok=True)
        person_path = uploads_dir / f"layered_{prev_job.id}.png"
        shutil.copy2(prev_job.result_image_path, person_path)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Upload a photo or select a base look.")

    job = TryOnJob(
        user_id=current_user.id,
        garment_id=garment.id,
        person_image_path=str(person_path),
        status="PENDING",
        stage_message="Queued for AI processing",
        consent_accepted=True,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(_execute_tryon_job, job.id)
    return TryOnCreateResponse(job_id=job.id, status=job.status, stage_message=job.stage_message)


@router.get("/history", response_model=list[TryOnJobOut])
def get_tryon_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    jobs = db.scalars(
        select(TryOnJob)
        .where(TryOnJob.user_id == current_user.id, TryOnJob.expires_at > utc_now())
        .order_by(TryOnJob.created_at.desc())
    ).all()
    return [_to_job_out(j) for j in jobs]


@router.get("/{job_id}", response_model=TryOnJobOut)
def get_tryon_status(job_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    job = db.get(TryOnJob, job_id)
    if not job or job.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Try-on job not found.")
    return _to_job_out(job)


@router.get("/{job_id}/result")
def view_tryon_result(job_id: str, current_user: User = Depends(_get_user_header_or_query), db: Session = Depends(get_db)):
    job = db.get(TryOnJob, job_id)
    if not job or job.user_id != current_user.id or not job.result_image_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result image not available.")
    p = Path(job.result_image_path)
    if not p.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result file expired or missing.")
    return FileResponse(p, media_type="image/png")


@router.get("/{job_id}/person")
def view_tryon_person(job_id: str, current_user: User = Depends(_get_user_header_or_query), db: Session = Depends(get_db)):
    job = db.get(TryOnJob, job_id)
    if not job or job.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Person image not available.")
    p = Path(job.person_image_path)
    if not p.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Person image expired or missing.")
    return FileResponse(p)


@router.get("/{job_id}/download")
def download_tryon_result(job_id: str, current_user: User = Depends(_get_user_header_or_query), db: Session = Depends(get_db)):
    job = db.get(TryOnJob, job_id)
    if not job or job.user_id != current_user.id or not job.result_image_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result image not available.")
    p = Path(job.result_image_path)
    if not p.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Result file expired or missing.")
    return FileResponse(p, media_type="image/png", filename=f"stylefit-tryon-{job.id[:8]}.png")