"""去掉生成图右下角的「豆包AI生成」水印。

做法：裁掉底部 4%，再按原始宽高比把画幅补回来（居中裁一点边），最后缩回原尺寸。
等效于整张图放大 4%，构图基本不变，但水印彻底没了。
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TARGETS = [
    ROOT / "public" / "assets" / "prologue",
    ROOT / "public" / "assets" / "ch1",
]
FRAC = 0.04
SKIP_PREFIX = "phone-"


def strip(im: Image.Image) -> Image.Image:
    w, h = im.size
    im = im.crop((0, 0, w, int(h * (1 - FRAC))))
    nw, nh = im.size
    want = w / h
    have = nw / nh
    if have > want:
        keep = int(round(nh * want))
        x = (nw - keep) // 2
        im = im.crop((x, 0, x + keep, nh))
    else:
        keep = int(round(nw / want))
        y = (nh - keep) // 2
        im = im.crop((0, y, nw, y + keep))
    return im.resize((w, h), Image.LANCZOS)


def main() -> None:
    total = 0
    for folder in TARGETS:
        if not folder.exists():
            continue
        for path in sorted(folder.glob("*.jpg")):
            if path.name.startswith(SKIP_PREFIX):
                continue
            with Image.open(path) as im:
                out = strip(im.convert("RGB"))
            out.save(path, "JPEG", quality=88, optimize=True, progressive=True)
            total += 1
            print(f"{path.parent.name}/{path.name}")
    print(f"\n处理 {total} 张")


if __name__ == "__main__":
    main()
