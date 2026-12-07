"""把小岛立绘的黑底抠成透明通道。

素材是「发光体 + 纯黑背景」。直接用 mix-blend-mode: screen 会被父级的
transform/opacity 隔离成一整个黑方块，所以这里按亮度做 alpha：
alpha = 亮度，rgb 反预乘回去，保证叠到场景上时的发光量和 screen 一致。
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "人物&水晶" / "小岛" / "小岛-基础.png"
DST = ROOT / "public" / "assets" / "prologue" / "xiaodao.png"


def main() -> None:
    with Image.open(SRC) as im:
        rgb = np.asarray(im.convert("RGB"), dtype=np.float32)

    lum = rgb.max(axis=2)
    alpha = lum.copy()
    alpha[alpha < 7] = 0  # 压掉黑底的噪点

    # 反预乘：让 rgb*alpha 还原成原本的亮度，叠上去才亮
    safe = np.maximum(alpha, 1.0)
    out_rgb = np.clip(rgb * 255.0 / safe[..., None], 0, 255).astype(np.uint8)
    out_a = np.clip(alpha, 0, 255).astype(np.uint8)

    out = Image.fromarray(np.dstack([out_rgb, out_a]), mode="RGBA")

    # 按可见区域裁掉多余的黑边，方便在场景里定位
    bbox = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if bbox:
        pad = int(max(bbox[2] - bbox[0], bbox[3] - bbox[1]) * 0.06)
        bbox = (
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(out.width, bbox[2] + pad),
            min(out.height, bbox[3] + pad),
        )
        out = out.crop(bbox)

    target_w = 720
    h = round(out.height * target_w / out.width)
    out = out.resize((target_w, h), Image.LANCZOS)

    DST.parent.mkdir(parents=True, exist_ok=True)
    out.save(DST, "PNG", optimize=True)
    print(f"{out.width}x{out.height}  {DST.stat().st_size/1024:.1f}KB  {DST.name}")


if __name__ == "__main__":
    main()
