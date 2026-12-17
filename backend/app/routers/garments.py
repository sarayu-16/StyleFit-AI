import json
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.database import get_db
from app.models import Garment, TryOnJob, User
from app.schemas import GarmentOut, GarmentUpdate
from app.services.image_security import save_validated_image

router = APIRouter(prefix="/api/garments", tags=["Garments"])


@router.get("", response_model=list[GarmentOut])
def list_garments(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = select(Garment).order_by(Garment.created_at.desc())
    if category and category != "all":
        stmt = stmt.where(Garment.category == category)
    if search:
        term = f"%{search.strip()}%"
        stmt = stmt.where(or_(Garment.name.ilike(term), Garment.brand.ilike(term)))
    return db.scalars(stmt).all()


@router.get("/admin/stats")
def admin_stats(_: User = Depends(require_admin), db: Session = Depends(get_db)):
    total_garments = db.scalar(select(func.count(Garment.id))) or 0
    total_jobs = db.scalar(select(func.count(TryOnJob.id))) or 0
    completed_jobs = db.scalar(select(func.count(TryOnJob.id)).where(TryOnJob.status == "COMPLETED")) or 0
    failed_jobs = db.scalar(select(func.count(TryOnJob.id)).where(TryOnJob.status == "FAILED")) or 0
    recent_failures = db.scalars(
        select(TryOnJob).where(TryOnJob.status == "FAILED").order_by(TryOnJob.created_at.desc()).limit(10)
    ).all()
    return {
        "total_garments": total_garments,
        "total_jobs": total_jobs,
        "completed_jobs": completed_jobs,
        "failed_jobs": failed_jobs,
        "recent_failures": [
            {"id": j.id, "garment_id": j.garment_id, "error": j.error_message, "created_at": j.created_at}
            for j in recent_failures
        ],
    }


@router.get("/{garment_id}", response_model=GarmentOut)
def get_garment(garment_id: int, db: Session = Depends(get_db)):
    garment = db.get(Garment, garment_id)
    if not garment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")
    return garment


@router.get("/{garment_id}/image")
def get_garment_image(garment_id: int, clean: bool = False, db: Session = Depends(get_db)):
    garment = db.get(Garment, garment_id)
    if not garment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")
    path_str = garment.clean_image_path if (clean and garment.clean_image_path) else garment.image_path
    img_path = Path(path_str)
    if not img_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment image file missing.")
    return FileResponse(img_path)


@router.post("", response_model=GarmentOut, status_code=status.HTTP_201_CREATED)
async def create_garment(
    name: str = Form(...),
    brand: str = Form("StyleFit Studio"),
    category: str = Form(...),
    vton_description: str = Form("casual clothing"),
    price: float = Form(...),
    size_chart_json: str | None = Form(default=None),
    tags_json: str | None = Form(default=None),
    image: UploadFile = File(...),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if category not in {"tops", "jeans", "dresses", "jackets", "accessories"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category.")

    saved_path = await save_validated_image(image, "garments")

    garment = Garment(
        name=name.strip(),
        brand=brand.strip(),
        category=category,
        vton_description=vton_description.strip(),
        price=price,
        image_path=str(saved_path),
        size_chart_json=json.loads(size_chart_json) if size_chart_json else None,
        tags_json=json.loads(tags_json) if tags_json else None,
    )
    db.add(garment)
    db.commit()
    db.refresh(garment)
    return garment


@router.put("/{garment_id}", response_model=GarmentOut)
def update_garment(
    garment_id: int,
    payload: GarmentUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    garment = db.get(Garment, garment_id)
    if not garment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(garment, field, value)
    db.commit()
    db.refresh(garment)
    return garment


@router.delete("/{garment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_garment(
    garment_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    garment = db.get(Garment, garment_id)
    if not garment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")
    for p_str in (garment.image_path, garment.clean_image_path):
        if p_str and Path(p_str).is_file():
            Path(p_str).unlink(missing_ok=True)
    db.delete(garment)
    db.commit()