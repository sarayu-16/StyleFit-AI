from sqlalchemy import select

from app.auth import hash_password
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import Garment, User

DEFAULT_SIZE_CHART = {
    "S": {"chest": [88, 94], "waist": [72, 78]},
    "M": {"chest": [95, 101], "waist": [79, 85]},
    "L": {"chest": [102, 108], "waist": [86, 92]},
    "XL": {"chest": [109, 116], "waist": [93, 100]},
}


def seed_database():
    Base.metadata.create_all(bind=engine)
    garments_dir = settings.storage_path / "garments"

    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.email == "admin@stylefit.ai")):
            db.add(
                User(
                    name="StyleFit Admin",
                    email="admin@stylefit.ai",
                    hashed_password=hash_password("admin123"),
                    role="admin",
                )
            )

        # (name, brand, category, vton_description, price, image_filename)
        samples = [
            ("Ivory Tailored Blazer", "StyleFit Studio", "jackets", "white tailored formal blazer", 89.99, "shirt.jpg"),
            ("Urban Jacket", "StyleFit Studio", "jackets", "stylish casual jacket", 79.99, "jackets.jpg"),
            ("Classic Graphic Tee", "Aura Wear", "tops", "casual cotton t-shirt", 29.99, "tshirt.jpg"),
            ("Royal Ivory Kurta Set", "Heritage Loom", "dresses", "cream traditional kurta and dhoti", 99.99, "traditional.png"),
        ]

        added = 0
        for name, brand, cat, desc, price, filename in samples:
            img_path = garments_dir / filename
            if not img_path.is_file():
                continue
            existing = db.scalar(select(Garment).where(Garment.name == name))
            if not existing:
                db.add(
                    Garment(
                        name=name,
                        brand=brand,
                        category=cat,
                        vton_description=desc,
                        price=price,
                        image_path=str(img_path),
                        size_chart_json=DEFAULT_SIZE_CHART,
                        tags_json=[cat, "featured"],
                    )
                )
                added += 1

        db.commit()
    print(f"Seed complete! Added {added} new garment(s). Admin: admin@stylefit.ai / admin123")


if __name__ == "__main__":
    seed_database()