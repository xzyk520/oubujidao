"""去掉 AI 生成图右下角的「豆包AI生成」水印。

思路：把那块矩形当作未知区域，用调和插值（Laplace 方程迭代）从四周推平，
再在边缘做一圈羽化，和周围的云/雾自然接上。
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# 水印大概位置（相对右下角的偏移），带一点余量
MARGIN_RIGHT = 26
MARGIN_BOTTOM = 22
BOX_W = 236
BOX_H = 96


def harmonic_fill(img: np.ndarray, x0: int, y0: int, x1: int, y1: int, iters: int = 1600) -> np.ndarray:
    out = img.astype(np.float64).copy()
    h, w = img.shape[:2]
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(w, x1), min(h, y1)
    # 用边界一圈的平均值当初值
    ring = np.concatenate(
        [
            out[y0, x0:x1],
            out[y1 - 1, x0:x1],
            out[y0:y1, x0],
            out[y0:y1, x1 - 1],
        ]
    )
    out[y0:y1, x0:x1] = ring.mean(axis=0)
    block = out[y0:y1, x0:x1]
    for _ in range(iters):
        up = out[y0 - 1 : y1 - 1, x0:x1] if y0 > 0 else block
        down = out[y0 + 1 : y1 + 1, x0:x1] if y1 < h else block
        left = out[y0:y1, x0 - 1 : x1 - 1] if x0 > 0 else block
        right = out[y0:y1, x0 + 1 : x1 + 1] if x1 < w else block
        block = (up + down + left + right) / 4.0
        out[y0:y1, x0:x1] = block
    return out


def clean(src: Path, dst: Path, quality: int = 90) -> None:
    im = Image.open(src).convert("RGB")
    arr = np.asarray(im)
    h, w = arr.shape[:2]
    x1 = w - MARGIN_RIGHT
    y1 = h - MARGIN_BOTTOM
    x0 = max(0, x1 - BOX_W)
    y0 = max(0, y1 - BOX_H)
    filled = harmonic_fill(arr, x0, y0, x1, y1)

    # 羽化：把填补区域用高斯模糊版的 alpha 混回原图
    mask = Image.new("L", (w, h), 0)
    mask.paste(255, (x0, y0, x1, y1))
    mask = mask.filter(ImageFilter.GaussianBlur(5))
    alpha = (np.asarray(mask).astype(np.float64) / 255.0)[:, :, None]
    merged = arr.astype(np.float64) * (1 - alpha) + filled * alpha
    Image.fromarray(np.clip(merged, 0, 255).astype(np.uint8)).save(dst, quality=quality, optimize=True)
    print(f"{src.name} → {dst.name}  修补区域 ({x0},{y0})-({x1},{y1})  {dst.stat().st_size // 1024} KB")


if __name__ == "__main__":
    clean(Path(sys.argv[1]), Path(sys.argv[2]))
