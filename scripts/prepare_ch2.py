"""第二关（悲伤）素材。同时裁掉生成图底部的水印。"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡2-悲伤"
OUT = ROOT / "public" / "assets" / "ch2"

SHOTS = {
    "2.1-雨中小镇.png": "2.1-town.jpg",
    "2.2-小布的病房.png": "2.2-ward.jpg",
    "2.3-玩纸船.png": "2.3-boat.jpg",
    "2.4-雨中街道.png": "2.4-street.jpg",
    "2.5-哥哥的房间.png": "2.5-room.jpg",
    "2.5-吉他.png": "2.5-guitar.jpg",
    "2.5-账单.png": "2.5-bill.jpg",
    "2.5-电脑.png": "2.5-computer.jpg",
    "2.5-车钥匙.png": "2.5-keys.jpg",
    "2.5-衣柜.png": "2.5-closet.jpg",
    "2.6-礼物.png": "2.6-gift.jpg",
    "2.7-得知哥哥去世.png": "2.7-call.jpg",
    "2.9-收集悲伤水晶.png": "2.9-crystal.jpg",
    "2.10-小吉纸船.png": "2.10-boat.jpg",
}


def fit_169(im: Image.Image) -> Image.Image:
    """裁掉底部水印，再按 16:9 居中裁回，最后统一 1920x1080。"""
    w, h = im.size
    im = im.crop((0, 0, w, int(h * 0.96)))
    nw, nh = im.size
    want = 16 / 9
    if nw / nh > want:
        keep = int(round(nh * want))
        x = (nw - keep) // 2
        im = im.crop((x, 0, x + keep, nh))
    else:
        keep = int(round(nw / want))
        y = (nh - keep) // 2
        im = im.crop((0, y, nw, y + keep))
    return im.resize((1920, 1080), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0.0
    for name, out in SHOTS.items():
        src = SRC / name
        if not src.exists():
            print(f"MISSING {name}")
            continue
        with Image.open(src) as im:
            im = fit_169(im.convert("RGB"))
        dst = OUT / out
        im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
        kb = dst.stat().st_size / 1024
        total += kb
        print(f"{kb:7.1f}KB {out}")
    print(f"\n合计 {total / 1024:.1f} MB")


if __name__ == "__main__":
    main()
