"""导出对话用的半身立绘。

素材已经抠好图（带 alpha），这里只做两件事：
1. 按角色的可见边界自动取「肩部以上」的景；
2. 缩到 760 高、转 WebP。
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "人物&水晶"
OUT = ROOT / "public" / "assets" / "portraits"

# 角色 -> (目录名, 英文前缀, 取景高度占人物可见高度的比例)
CHARACTERS = {
    "xiaoji": ("小吉", "xiaoji", 0.46),
    "xiaoou": ("小偶", "xiaoou", 0.46),
    "xiaobu": ("小布", "xiaobu", 0.46),
    "xiaodao": ("小岛", "xiaodao", 1.0),
}

# 中文表情名 -> 文件名后缀（去掉括号里的补充说明）
MOOD_KEY = {
    "基础": "base",
    "喜悦": "joy",
    "嫉妒": "envy",
    "平静": "calm",
    "平静（完全体）": "calm",
    "悲伤": "sorrow",
    "惊喜": "surprise",
    "愤怒": "anger",
    "麻木": "numb",
    "开心": "happy",
    "悲伤共情": "empathy",
    "疑惑": "puzzled",
    "严肃": "serious",
}

TARGET_H = 760


def mood_of(stem: str) -> str | None:
    """从「小吉-嫉妒」这种文件名里取出表情后缀。"""
    if "-" not in stem:
        return None
    mood = stem.split("-", 1)[1]
    return MOOD_KEY.get(mood)


ALPHA_FLOOR = 12


def defog(im: Image.Image) -> Image.Image:
    """素材边缘有一层 alpha≈3 的白雾，叠在画面上就是一块可见的矩形。
    这里把低于阈值的 alpha 直接归零，再把剩下的拉回满量程，边缘不会变硬。"""
    a = np.array(im.getchannel("A"), dtype=np.float32)
    a = np.where(a < ALPHA_FLOOR, 0.0, a)
    a = np.clip((a - ALPHA_FLOOR) * 255.0 / (255.0 - ALPHA_FLOOR), 0, 255)
    im = im.copy()
    im.putalpha(Image.fromarray(a.astype(np.uint8)))
    return im


def frame(im: Image.Image, top_ratio: float) -> Image.Image:
    """裁到人物可见范围，再取上半身。"""
    im = defog(im)
    bbox = im.getchannel("A").getbbox()
    if bbox:
        im = im.crop(bbox)
    w, h = im.size
    if top_ratio < 1:
        # 稍微收一下左右，避免肩膀两侧留太多空
        im = im.crop((round(w * 0.06), 0, round(w * 0.94), round(h * top_ratio)))
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    made = []

    for slug, (folder, prefix, top_ratio) in CHARACTERS.items():
        for src in sorted((SRC / folder).glob("*.png")):
            key = mood_of(src.stem)
            if not key:
                print(f"SKIP {src.name}")
                continue

            with Image.open(src) as im:
                im = im.convert("RGBA")
                im = frame(im, top_ratio)
                h = TARGET_H
                w = round(im.width * h / im.height)
                im = im.resize((w, h), Image.LANCZOS)

            dst = OUT / f"{prefix}-{key}.webp"
            im.save(dst, "WEBP", quality=88, method=6, alpha_quality=100, exact=True)
            made.append((f"{prefix}-{key}", dst, im))
            print(f"{prefix:9} {key:9} {im.size[0]}x{im.size[1]}  {dst.stat().st_size/1024:6.1f}KB")

    # 深色底预览，确认取景
    if made:
        picks = [m for m in made if m[0].endswith(("base", "envy", "happy"))] or made[:6]
        gap = 18
        width = sum(p[2].width for p in picks) + gap * (len(picks) + 1)
        sheet = Image.new("RGB", (width, TARGET_H + 36), (22, 24, 30))
        x = gap
        for _, _, im in picks:
            sheet.paste(im, (x, 18), im)
            x += im.width + gap
        sheet.save(OUT / "_preview.png")
        print("preview ->", OUT / "_preview.png")


if __name__ == "__main__":
    main()
