import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401 - register SQLAlchemy models
from app.config import settings
from app.database import Base, engine
from app.routers import auth, dashboard, garments, tryon
from app.services.cleanup import periodic_cleanup_loop, purge_expired_tryon_jobs


@asynccontextmanager
async def lifespan(_: FastAPI):
    for sub in ("uploads", "results", "garments"):
        (settings.storage_path / sub).mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    purge_expired_tryon_jobs()
    cleanup_task = asyncio.create_task(periodic_cleanup_loop())
    try:
        yield
    finally:
        cleanup_task.cancel()


app = FastAPI(title="StyleFit AI API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(garments.router)
app.include_router(tryon.router)
app.include_router(dashboard.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "StyleFit AI"}