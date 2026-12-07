"""第三关（愤怒）素材。"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡3-愤怒"
OUT = ROOT / "public" / "assets" / "ch3"

SHOTS = {
    "3.2-办公室.png": "3.2-office.jpg",
    "3.2-回到办公桌.png": "3.2-desk.jpg",
    "3.3-医院的账单.png": "3.3-bill.jpg",
    "3.3-哥哥病房.png": "3.3-ward.jpg",
    "3.4-送外卖.png": "3.4-delivery.jpg",
    "3.5、3.6-通宵加班.png": "3.6-overnight.jpg",
    "3.7-被偷走的报告.png": "3.7-report.jpg",
    "3.8-哥哥家过夜.png": "3.8-home.jpg",
    "3.8-起床.png": "3.8-wake.jpg",
    "3.9-迟到被骂.png": "3.9-late.jpg",
    "3.10-临近崩溃.png": "3.10-break.jpg",
    "3.11-病房.png": "3.11-ward.jpg",
    "3.12-收集愤怒水晶.png": "3.12-crystal.jpg",
}


def fit_169(im: Image.Image) -> Image.Image:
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
