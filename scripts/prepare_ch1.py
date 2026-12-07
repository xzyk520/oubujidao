"""第一关（嫉妒）所需素材：压缩到 public/assets/ch1。"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡1-嫉妒"
OUT = ROOT / "public" / "assets" / "ch1"

SHOTS = {
    "1.1-写作业.png": "1.1-study.jpg",
    "1.1-熄灯.png": "1.1-lightsout.jpg",
    "1.2-自行车.png": "1.2-bike.jpg",
    "1.2-儿时画册.png": "1.2-sketchbook.jpg",
    "1.3-搬行李.png": "1.3-luggage.jpg",
    "1.3-送行.png": "1.3-farewell.jpg",
}


def main() -> None:
    total = 0.0
    for name, out_name in SHOTS.items():
        src = SRC / name
        if not src.exists():
            print(f"MISSING {name}")
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            if im.width > 1920:
                h = round(im.height * 1920 / im.width)
                im = im.resize((1920, h), Image.LANCZOS)
            dst = OUT / out_name
            dst.parent.mkdir(parents=True, exist_ok=True)
            im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
            kb = dst.stat().st_size / 1024
            total += kb
            print(f"{im.width}x{im.height}  {kb:7.1f}KB  {out_name}")
    print(f"\n合计 {total/1024:.1f} MB -> {OUT}")


if __name__ == "__main__":
    main()
