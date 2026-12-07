from pathlib import Path
from PIL import Image

ROOT = Path(".")
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡4-喜悦"
OUT = ROOT / "public" / "assets" / "ch4"
OUT.mkdir(parents=True, exist_ok=True)

SHOTS = {
    "4.1-项目完成.png": "4.1-done.jpg",
    "4.2-射击铺.png": "4.2-shooting.jpg",
    "4.3-逛夜市.png": "4.3-market.jpg",
    "4.3-打牌.png": "4.3-cards.jpg",
    "4.4-点单.png": "4.4-order.jpg",
    "4.5-夜市主街.png": "4.5-street.jpg",
    "4.6-深夜路边.png": "4.6-road.jpg",
    "4.6-哥哥消息.png": "4.6-message.jpg",
    "4.7-收集喜悦水晶.png": "4.7-crystal.jpg",
}

def fit(im):
    w, h = im.size
    im = im.crop((0, 0, w, int(h * 0.96)))
    nw, nh = im.size
    if nw / nh > 16 / 9:
        k = int(round(nh * 16 / 9)); x = (nw - k) // 2
        im = im.crop((x, 0, x + k, nh))
    else:
        k = int(round(nw * 9 / 16)); y = (nh - k) // 2
        im = im.crop((0, y, nw, y + k))
    return im.resize((1920, 1080), Image.LANCZOS)

total = 0
for name, out in SHOTS.items():
    src = SRC / name
    if not src.exists():
        print("MISSING", name); continue
    with Image.open(src) as im:
        im = fit(im.convert("RGB"))
    dst = OUT / out
    im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
    kb = dst.stat().st_size / 1024; total += kb
    print(f"{kb:7.1f}KB {out}")
print(f"合计 {total/1024:.1f} MB")
