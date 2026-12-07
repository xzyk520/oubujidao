from pathlib import Path
from PIL import Image

ROOT = Path(".")
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡5-惊喜"
OUT = ROOT / "public" / "assets" / "ch5"
OUT.mkdir(parents=True, exist_ok=True)

SHOTS = {
    "5.1-宿舍楼下.png": "5.1-dorm.jpg",
    "5.1-搭帐篷.png": "5.1-tent.jpg",
    "5.2-小吉钓鱼.png": "5.2-fishing.jpg",
    "5.3-营地.png": "5.3-camp.jpg",
    "5.5-森林散步.png": "5.5-forest.jpg",
    "5.5-放飞萤火虫.png": "5.5-release.jpg",
    "5.6-夜空.png": "5.6-night.jpg",
    "5.7-收集惊喜水晶.png": "5.7-crystal.jpg",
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
