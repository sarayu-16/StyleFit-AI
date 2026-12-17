import io
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import settings

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}


async def save_validated_image(upload: UploadFile, subfolder: str) -> Path:
    """Validate MIME type, size, and magic bytes, strip EXIF, and save with UUID filename."""
    if upload.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, and WEBP images are allowed.",
        )

    raw_bytes = await upload.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw_bytes) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds max size of {settings.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            if img.format not in ALLOWED_PIL_FORMATS:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported image format.")
            img.verify()

        # Re-open cleanly to strip EXIF/GPS metadata and normalize orientation
        with Image.open(io.BytesIO(raw_bytes)) as img:
            clean_img = ImageOps.exif_transpose(img).convert("RGBA" if img.mode == "RGBA" else "RGB")
            ext = ".png" if clean_img.mode == "RGBA" else ".jpg"
            target_dir = settings.storage_path / subfolder
            target_dir.mkdir(parents=True, exist_ok=True)
            dest_path = target_dir / f"{uuid.uuid4().hex}{ext}"
            clean_img.save(dest_path, format="PNG" if ext == ".png" else "JPEG", quality=92)
            return dest_path
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Corrupted or invalid image file.")