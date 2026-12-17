from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------- Auth & User ----------
class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserMeasurementsUpdate(BaseModel):
    height_cm: float | None = Field(default=None, gt=80, lt=250)
    weight_kg: float | None = Field(default=None, gt=25, lt=250)
    chest_cm: float | None = Field(default=None, gt=50, lt=180)
    waist_cm: float | None = Field(default=None, gt=40, lt=180)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    name: str
    role: str
    height_cm: float | None = None
    weight_kg: float | None = None
    chest_cm: float | None = None
    waist_cm: float | None = None
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Garments ----------
class GarmentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    brand: str = Field(default="StyleFit Studio", max_length=120)
    category: str = Field(pattern="^(tops|jeans|dresses|jackets|accessories)$")
    vton_description: str = Field(default="casual clothing", max_length=255)
    price: float = Field(gt=0)
    size_chart_json: dict[str, Any] | None = None
    tags_json: list[str] | None = None


class GarmentUpdate(BaseModel):
    name: str | None = None
    brand: str | None = None
    category: str | None = Field(default=None, pattern="^(tops|jeans|dresses|jackets|accessories)$")
    vton_description: str | None = None
    price: float | None = Field(default=None, gt=0)
    size_chart_json: dict[str, Any] | None = None
    tags_json: list[str] | None = None


class GarmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    brand: str
    category: str
    vton_description: str
    price: float
    image_path: str
    clean_image_path: str | None = None
    size_chart_json: dict[str, Any] | None = None
    tags_json: list[str] | None = None
    created_at: datetime


# ---------- Try-On Jobs ----------
class TryOnCreateResponse(BaseModel):
    job_id: str
    status: str
    stage_message: str


class TryOnJobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    garment_id: int
    status: str
    stage_message: str
    error_message: str | None = None
    result_url: str | None = None
    person_url: str | None = None
    created_at: datetime
    expires_at: datetime


# ---------- Dashboard / Cart / Looks ----------
class SavedLookCreate(BaseModel):
    tryon_job_id: str
    title: str = Field(default="My Look", max_length=150)


class SavedLookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tryon_job_id: str
    title: str
    created_at: datetime


class CartItemAdd(BaseModel):
    garment_id: int
    selected_size: str = Field(default="M", max_length=10)
    quantity: int = Field(default=1, ge=1, le=20)