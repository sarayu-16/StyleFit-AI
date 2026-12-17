import asyncio
import logging
from pathlib import Path

from sqlalchemy import select

from app.database import SessionLocal
from app.models import TryOnJob, utc_now

logger = logging.getLogger(__name__)


def _unlink_safe(path_str: str | None) -> None:
    if not path_str:
        return
    try:
        p = Path(path_str)
        if p.is_file():
            p.unlink()
    except OSError as exc:
        logger.warning("Failed to delete file %s: %s", path_str, exc)


def purge_expired_tryon_jobs() -> int:
    """Delete expired TryOnJob rows and their temporary upload/result images."""
    now = utc_now()
    deleted_count = 0
    with SessionLocal() as db:
        expired_jobs = db.scalars(select(TryOnJob).where(TryOnJob.expires_at < now)).all()
        for job in expired_jobs:
            _unlink_safe(job.person_image_path)
            _unlink_safe(job.result_image_path)
            db.delete(job)
            deleted_count += 1
        if deleted_count:
            db.commit()
            logger.info("24h cleanup removed %d expired try-on jobs.", deleted_count)
    return deleted_count


async def periodic_cleanup_loop(interval_seconds: int = 3600) -> None:
    """Background task running every hour while FastAPI is alive."""
    while True:
        try:
            await asyncio.to_thread(purge_expired_tryon_jobs)
        except Exception as exc:
            logger.error("Cleanup loop error: %s", exc)
        await asyncio.sleep(interval_seconds)