from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import CartItem, Favourite, Garment, SavedLook, TryOnJob, User
from app.schemas import CartItemAdd, GarmentOut, SavedLookCreate, SavedLookOut

router = APIRouter(prefix="/api", tags=["Dashboard"])


# ---------- Favourites ----------
@router.get("/favourites", response_model=list[GarmentOut])
def list_favourites(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    favs = db.scalars(select(Favourite).where(Favourite.user_id == current_user.id)).all()
    return [f.garment for f in favs]


@router.post("/favourites/{garment_id}", status_code=status.HTTP_201_CREATED)
def add_favourite(garment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.get(Garment, garment_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")
    existing = db.scalar(
        select(Favourite).where(Favourite.user_id == current_user.id, Favourite.garment_id == garment_id)
    )
    if not existing:
        db.add(Favourite(user_id=current_user.id, garment_id=garment_id))
        db.commit()
    return {"message": "Added to favourites"}


@router.delete("/favourites/{garment_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favourite(garment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    fav = db.scalar(
        select(Favourite).where(Favourite.user_id == current_user.id, Favourite.garment_id == garment_id)
    )
    if fav:
        db.delete(fav)
        db.commit()


# ---------- Saved Looks ----------
@router.get("/looks", response_model=list[SavedLookOut])
def list_saved_looks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(SavedLook).where(SavedLook.user_id == current_user.id).order_by(SavedLook.created_at.desc())
    ).all()


@router.post("/looks", response_model=SavedLookOut, status_code=status.HTTP_201_CREATED)
def save_look(payload: SavedLookCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    job = db.get(TryOnJob, payload.tryon_job_id)
    if not job or job.user_id != current_user.id or job.status != "COMPLETED":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Completed try-on job not found.")
    look = SavedLook(user_id=current_user.id, tryon_job_id=job.id, title=payload.title.strip())
    db.add(look)
    db.commit()
    db.refresh(look)
    return look


@router.delete("/looks/{look_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_look(look_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    look = db.get(SavedLook, look_id)
    if look and look.user_id == current_user.id:
        db.delete(look)
        db.commit()


# ---------- Shopping Cart ----------
@router.get("/cart")
def get_cart(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.scalars(select(CartItem).where(CartItem.user_id == current_user.id)).all()
    return [
        {
            "id": item.id,
            "garment": GarmentOut.model_validate(item.garment),
            "selected_size": item.selected_size,
            "quantity": item.quantity,
        }
        for item in items
    ]


@router.post("/cart", status_code=status.HTTP_201_CREATED)
def add_to_cart(payload: CartItemAdd, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.get(Garment, payload.garment_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Garment not found.")
    existing = db.scalar(
        select(CartItem).where(
            CartItem.user_id == current_user.id,
            CartItem.garment_id == payload.garment_id,
            CartItem.selected_size == payload.selected_size,
        )
    )
    if existing:
        existing.quantity += payload.quantity
    else:
        db.add(
            CartItem(
                user_id=current_user.id,
                garment_id=payload.garment_id,
                selected_size=payload.selected_size,
                quantity=payload.quantity,
            )
        )
    db.commit()
    return {"message": "Added to cart"}


@router.delete("/cart/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_cart(item_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.get(CartItem, item_id)
    if item and item.user_id == current_user.id:
        db.delete(item)
        db.commit()