from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    DATABASE_URL: str
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    HF_TOKEN: str | None = None
    HF_VTON_SPACE: str = "yisol/IDM-VTON"
    STORAGE_DIR: str = str(ROOT_DIR / "storage")

    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024  # 5 MB
    TRYON_RETENTION_HOURS: int = 24

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def storage_path(self) -> Path:
        p = Path(self.STORAGE_DIR)
        if not p.is_absolute():
            p = (Path(__file__).resolve().parents[1] / p).resolve()
        return p


settings = Settings()