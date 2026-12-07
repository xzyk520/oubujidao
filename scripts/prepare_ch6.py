from pathlib import Path
from PIL import Image

ROOT = Path(".")
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡6-平静"
OUT = ROOT / "public" / "assets" / "ch6"
OUT.mkdir(parents=True, exist_ok=True)

SHOTS = {
    "6.1-公交车内.png": "6.1-bus.jpg",
    "6.2-公交车窗外.png": "6.2-window.jpg",
    "6.3&6.4-空公交车.png": "6.3-empty.jpg",
    "6.5-回家.png": "6.5-home.jpg",
    "6.7-收集平静水晶.png": "6.7-crystal.jpg",
    "6.8-集齐水晶（精灵版）.png": "6.8-all.jpg",
    "6.9-苏醒（天花板）.png": "6.9-ceiling.jpg",
    "6.9-苏醒（手部特写）.png": "6.9-hand.jpg",
    "6.9-苏醒（监护仪特写）.png": "6.9-monitor.jpg",
    "6.9-尾声.png": "6.9-end.jpg",
}


def fit(im: Image.Image) -> Image.Image:
    w, h = im.size
    im = im.crop((0, 0, w, int(h * 0.96)))
    nw, nh = im.size
    if nw / nh > 16 / 9:
        k = int(round(nh * 16 / 9))
        x = (nw - k) // 2
        im = im.crop((x, 0, x + k, nh))
    else:
        k = int(round(nw * 9 / 16))
        y = (nh - k) // 2
        im = im.crop((0, y, nw, y + k))
    return im.resize((1920, 1080), Image.LANCZOS)


total = 0.0
for name, out in SHOTS.items():
    src = SRC / name
    if not src.exists():
        print("MISSING", name)
        continue
    with Image.open(src) as im:
        im = fit(im.convert("RGB"))
    dst = OUT / out
    im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
    kb = dst.stat().st_size / 1024
    total += kb
    print(f"{kb:7.1f}KB {out}")
print(f"合计 {total / 1024:.1f} MB")
