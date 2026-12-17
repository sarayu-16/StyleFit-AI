import argparse
import logging
import os
import shutil
import tempfile
from pathlib import Path

from dotenv import load_dotenv
from gradio_client import Client, handle_file
from PIL import Image, ImageOps

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(ENV_PATH)

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


class VTONInferenceError(RuntimeError):
    """Raised when virtual try-on generation fails."""


def _prepare_image(src_path: Path, dst_path: Path, max_size: tuple[int, int] = (768, 1024)) -> Path:
    """Fix EXIF rotation, convert to RGB, and resize safely before uploading."""
    with Image.open(src_path) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", img.size, (255, 255, 255))
            rgba = img.convert("RGBA")
            bg.paste(rgba, mask=rgba.split()[3])
            img = bg
        else:
            img = img.convert("RGB")

        img.thumbnail(max_size, Image.Resampling.LANCZOS)
        img.save(dst_path, format="PNG")
    return dst_path


def run_tryon(
    person_img_path: str,
    garment_img_path: str,
    garment_des: str = "casual outfit",
    output_path: str = "output.png",
    auto_crop: bool = True,
    denoise_steps: int = 30,
    seed: int = 42,
) -> str:
    person_src = Path(person_img_path)
    garment_src = Path(garment_img_path)
    out_file = Path(output_path)

    if not person_src.is_file():
        raise FileNotFoundError(f"Person image not found: {person_src}")
    if not garment_src.is_file():
        raise FileNotFoundError(f"Garment image not found: {garment_src}")

    space_id = os.getenv("HF_VTON_SPACE", "yisol/IDM-VTON")
    hf_token = os.getenv("HF_TOKEN")

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        prepared_person = _prepare_image(person_src, tmp / "person.png")
        prepared_garment = _prepare_image(garment_src, tmp / "garment.png")

        try:
            logger.info("Connecting to Hugging Face Space: %s", space_id)
            client = Client(space_id, token=hf_token)

            logger.info("Generating virtual try-on (steps=%s, seed=%s)...", denoise_steps, seed)
            result = client.predict(
                dict={
                    "background": handle_file(str(prepared_person)),
                    "layers": [],
                    "composite": None,
                },
                garm_img=handle_file(str(prepared_garment)),
                garment_des=garment_des,
                is_checked=True,
                is_checked_crop=auto_crop,
                denoise_steps=denoise_steps,
                seed=seed,
                api_name="/tryon",
            )
        except Exception as exc:
            raise VTONInferenceError(f"IDM-VTON inference failed: {exc}") from exc

        generated_path = result[0]["path"] if isinstance(result[0], dict) else result[0]
        if not generated_path or not Path(generated_path).is_file():
            raise VTONInferenceError("Space returned no valid output image.")

        out_file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(generated_path, out_file)
        logger.info("Saved try-on result to: %s", out_file.resolve())
        return str(out_file)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Test StyleFit AI Virtual Try-On CLI")
    parser.add_argument("--person", required=True, help="Path to person photo")
    parser.add_argument("--garment", required=True, help="Path to garment photo")
    parser.add_argument("--desc", default="casual t-shirt", help="Short garment description")
    parser.add_argument("--out", default="../storage/results/test_output.png", help="Output path")
    args = parser.parse_args()

    run_tryon(
        person_img_path=args.person,
        garment_img_path=args.garment,
        garment_des=args.desc,
        output_path=args.out,
    )