# StyleFit AI — Virtual Try-On & Smart Fashion Platform

StyleFit AI is a full-stack, AI-powered fashion shopping and virtual try-on web application. Users can browse a curated clothing catalog, upload a photo to virtually try on outfits using **IDM-VTON**, compare before/after looks with an interactive slider, layer multiple garments, calculate their best clothing size, save favourite looks, and download generated try-on images.

---

## Key Features

- **AI Virtual Try-On Studio:** Asynchronous cloth-overlay generation powered by `yisol/IDM-VTON` via Hugging Face Spaces (`gradio_client`).
- **Interactive Before/After Slider & HD Download:** Compare original and generated images side-by-side and download results as PNG.
- **Multi-Garment Layering:** Reuse a generated try-on result as the base photo to layer additional items.
- **Fashion Catalog:** Browse garments by category (`Tops`, `Jeans & Trousers`, `Dresses`, `Jackets`, `Accessories`), search by name or brand, save favourites, and add items to cart.
- **Wardrobe Dashboard:** View 24-hour try-on history, saved looks, side-by-side look comparison, favourites, and shopping cart.
- **Smart Size Recommendation:** Recommends clothing sizes (`S`, `M`, `L`, `XL`) from chest, waist, height, weight, and fit preference (`Slim`, `Regular`, `Oversized`), saving user measurements to their profile.
- **Admin Dashboard:** Upload and delete garments, view try-on job statistics, and monitor failed AI jobs.
- **Privacy & Upload Security:**
  - Argon2 password hashing (`pwdlib`) & JWT authentication (`PyJWT`)
  - Image MIME, size (5 MB max), and Pillow magic-byte validation with EXIF/GPS metadata stripping
  - Per-user try-on rate limiting (10 jobs per 15 minutes)
  - Automated 24-hour cleanup of temporary user photos and expired try-on jobs

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, Framer Motion, Lucide React, React Router, Axios |
| **Backend** | Python 3.13, FastAPI, SQLAlchemy 2.0, Pydantic v2, PyJWT, `pwdlib[argon2]` |
| **Database** | MySQL 8 (`PyMySQL` + `cryptography`) |
| **AI & Imaging** | Hugging Face Spaces (`gradio_client` / `yisol/IDM-VTON`), Pillow |

---

## Architecture Overview

```mermaid
flowchart LR
    U[React + Vite UI] -->|JWT + REST API| API[FastAPI Backend]
    API -->|SQLAlchemy 2.0| DB[(MySQL 8)]
    API -->|BackgroundTasks| VTON[vton/inference.py]
    VTON -->|gradio_client| HF[Hugging Face IDM-VTON]
    API -->|Read/Write| FS[(Local Storage)]
    CL[24h Cleanup Loop] -->|Purge Expired| DB
    CL -->|Unlink Files| FS
```

---

## Project Structure

```text
StyleFit-AI/
├── backend/
│   ├── app/
│   │   ├── routers/          # auth, garments, tryon, dashboard endpoints
│   │   ├── services/         # upload security & 24h cleanup service
│   │   ├── auth.py           # Argon2 hashing & JWT dependencies
│   │   ├── config.py         # Pydantic settings
│   │   ├── database.py       # SQLAlchemy engine & session
│   │   ├── main.py           # FastAPI app, CORS, lifespan cleanup
│   │   ├── models.py         # User, Garment, TryOnJob, Favourite, SavedLook, CartItem
│   │   └── schemas.py        # Request/Response DTOs
│   ├── vton/
│   │   └── inference.py      # Hugging Face IDM-VTON client & CLI
│   └── seed.py               # Initial admin user & sample garments seeder
├── frontend/
│   └── src/
│       ├── components/       # Navbar, Footer
│       ├── context/          # AuthContext & AuthContextStore
│       ├── pages/            # Home, Catalog, TryOnStudio, SizeGuide, Dashboard, Admin, Login, Register
│       └── services/         # Axios client & media URL helpers
├── storage/
│   ├── garments/             # Catalog product images
│   ├── uploads/              # Temporary user uploads (auto-deleted after 24h)
│   └── results/              # Generated try-on images (auto-deleted after 24h)
├── .env.example
└── README.md
```

---
# proof of work

<h1 align="center">StyleFit AI 👕</h1>

<p align="center">
  A virtual try-on project that uses AI to preview how a garment looks on a person.
</p>

<h2 align="center">📸 Screenshots</h2>

<table align="center">
  <tr>
    <td align="center"><img src="A1.png" alt="Screen 1" width="400"><br><b>Screen 1</b></td>
    <td align="center"><img src="A2.png" alt="Screen 2" width="400"><br><b>Screen 2</b></td>
  </tr>
  <tr>
    <td align="center"><img src="A3.png" alt="Screen 3" width="400"><br><b>Screen 3</b></td>
    <td align="center"><img src="A4.png" alt="Screen 4" width="400"><br><b>Screen 4</b></td>
  </tr>
  <tr>
    <td align="center"><img src="A5.png" alt="Screen 5" width="400"><br><b>Screen 5</b></td>
    <td align="center"><img src="A6.png" alt="Screen 6" width="400"><br><b>Screen 6</b></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="Screenshot%20(1405).png" alt="Screen 7" width="400"><br><b>Screen 7</b></td>
  </tr>
</table>

<h2 align="center">👩‍💻 Author</h2>

<p align="center">
  <b>Sarayu</b><br>
  <a href="https://github.com/sarayu-16">@sarayu-16</a>
</p>

## Local Setup

### 1. Database (MySQL)
Create the database and user in MySQL:
```sql
CREATE DATABASE IF NOT EXISTS stylefit_db;
CREATE USER IF NOT EXISTS 'stylefit'@'localhost' IDENTIFIED BY 'stylefit123';
GRANT ALL PRIVILEGES ON stylefit_db.* TO 'stylefit'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Environment Variables
Copy `.env.example` to `.env` in the root folder and set your `HF_TOKEN` and `JWT_SECRET`.

### 3. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install fastapi uvicorn[standard] sqlalchemy pymysql cryptography pydantic-settings pyjwt pwdlib[argon2] python-multipart email-validator slowapi gradio_client pillow python-dotenv
python seed.py
uvicorn app.main:app --reload --reload-dir app --reload-dir vton
```
- API Docs: `http://127.0.0.1:8000/docs`
- Default Admin: `admin@stylefit.ai` / `admin123`

### 4. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
- Web App: `http://localhost:5173`

---

## Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login and receive JWT |
| `GET` | `/api/garments` | List/filter/search garments |
| `POST` | `/api/garments` | Upload new garment (Admin) |
| `POST` | `/api/tryon` | Submit async try-on job |
| `GET` | `/api/tryon/{job_id}` | Poll job status & result URL |
| `GET` | `/api/tryon/{job_id}/download` | Download generated try-on PNG |
| `GET` | `/api/tryon/history` | List active user try-on jobs |
| `GET/POST/DELETE` | `/api/favourites`, `/api/looks`, `/api/cart` | Wardrobe & cart management |

---

## Roadmap / Future Enhancements

- Pre-try-on pose & lighting validation with MediaPipe Pose + OpenCV
- Automatic garment background removal (`rembg`) on admin upload
- Vision-Language Model (VLM) AI Fashion Stylist recommendations
- Celery + Redis worker queue & Docker Compose deployment
- Automated `pytest` integration test suite

---

## License & Attribution

Built for educational/portfolio demonstration. Virtual try-on inference uses Hugging Face Spaces (`yisol/IDM-VTON`); check upstream model licenses before any commercial deployment.
