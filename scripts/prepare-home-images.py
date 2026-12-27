from __future__ import annotations

from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "home-products"
SOURCES = {
    "hairdoc-oil.webp": "https://awpl-kycdocs.s3.ap-south-1.amazonaws.com/upload1/product/_T51211_960923.jpg",
    "dentodoc-cream.webp": "https://awpl-kycdocs.s3.ap-south-1.amazonaws.com/upload1/product/_T5011.jpeg",
    "jeeveda-rice-bran-oil-2l.webp": "https://awpl-kycdocs.s3.ap-south-1.amazonaws.com/upload1/product/_T16122_756881.jpg",
    "jeeveda-rice-bran-oil-5l.webp": "https://awpl-kycdocs.s3.ap-south-1.amazonaws.com/upload1/product/_T16222_417330.jpg",
}
MAX_SOURCE_BYTES = 8 * 1024 * 1024
MAX_OUTPUT_BYTES = 90 * 1024


def prepare_image(filename: str, url: str) -> None:
    request = Request(url, headers={"User-Agent": "HariRamAWPLStore-ImageOptimizer/1.0"})
    with urlopen(request, timeout=30) as response:
        if response.status != 200:
            raise RuntimeError(f"Official product image returned HTTP {response.status}: {filename}")
        mime = response.headers.get_content_type()
        if not mime.startswith("image/"):
            raise RuntimeError(f"Official product image has unexpected MIME {mime}: {filename}")
        source = response.read(MAX_SOURCE_BYTES + 1)

    if not source or len(source) > MAX_SOURCE_BYTES:
        raise RuntimeError(f"Official product image is empty or exceeds size guard: {filename}")

    with Image.open(BytesIO(source)) as original:
        original.verify()
    with Image.open(BytesIO(source)) as original:
        image = original.convert("RGB")
        OUTPUT.mkdir(parents=True, exist_ok=True)
        stem = Path(filename).stem
        for bound in (160, 240, 320, 420):
            variant = image.copy()
            variant.thumbnail((bound, bound), Image.Resampling.LANCZOS)
            suffix = "" if bound == 420 else f"-{bound}"
            destination = OUTPUT / f"{stem}{suffix}.webp"
            variant.save(destination, "WEBP", quality=78, method=5)
            size = destination.stat().st_size
            if size > MAX_OUTPUT_BYTES:
                destination.unlink(missing_ok=True)
                raise RuntimeError(f"Optimized image exceeds {MAX_OUTPUT_BYTES} bytes: {destination.name}")
            print(f"Prepared {destination.name}: {size} bytes from {len(source)} source bytes")


def main() -> None:
    for filename, url in SOURCES.items():
        prepare_image(filename, url)


if __name__ == "__main__":
    main()
