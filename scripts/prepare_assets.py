"""把序章需要的素材复制到 public/assets，并压到适合网页的分辨率。

原始素材是 2048×1152 的大图（单张 2MB+），直接用会让首屏加载很慢。
这里统一长边压到 1920，转成高质量 JPEG；带透明通道的立绘保留 PNG。
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材"
OUT = ROOT / "public" / "assets" / "prologue"

# 源文件 -> 目标名（全 ASCII，避免中文路径在 URL 里的编码问题）
SHOTS = {
    "剧情/关卡0-序篇/0.1-病房天花板.png": "ceiling.jpg",
    "剧情/关卡0-序篇/0.1-输液管特写.png": "iv.jpg",
    "剧情/关卡0-序篇/0.1-心电监护仪.png": "monitor.jpg",
    "剧情/关卡0-序篇/0.1-病房.png": "ward.jpg",
    "剧情/关卡0-序篇/0.1-病房（黑白版）.png": "ward_bw.jpg",
    "剧情/关卡0-序篇/0.1-公交车轮廓.png": "out_bus.jpg",
    "剧情/关卡0-序篇/0.1-帐篷轮廓.png": "out_tent.jpg",
    "剧情/关卡0-序篇/0.1-烤串轮廓.png": "out_skewer.jpg",
    "剧情/关卡0-序篇/0.1-电脑轮廓.png": "out_computer.jpg",
    "剧情/关卡0-序篇/0.1-纸船轮廓.png": "out_boat.jpg",
    "剧情/关卡0-序篇/0.1-房子轮廓.png": "out_house.jpg",
    "剧情/关卡0-序篇/0.2-儿时书房.png": "study.jpg",
    "剧情/关卡0-序篇/0.3-第三视角.png": "third.jpg",
}

SPRITES = {
    "人物&水晶/小岛/小岛-基础.png": "xiaodao.png",
}


def save_shot(src: Path, dst: Path, max_w: int = 1920, quality: int = 88) -> tuple[int, int]:
    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.width > max_w:
            h = round(im.height * max_w / im.width)
            im = im.resize((max_w, h), Image.LANCZOS)
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, "JPEG", quality=quality, optimize=True, progressive=True)
        return im.size


def save_sprite(src: Path, dst: Path, max_w: int = 900) -> tuple[int, int]:
    with Image.open(src) as im:
        im = im.convert("RGBA")
        if im.width > max_w:
            h = round(im.height * max_w / im.width)
            im = im.resize((max_w, h), Image.LANCZOS)
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, "PNG", optimize=True)
        return im.size


def main() -> None:
    total = 0
    for rel, name in SHOTS.items():
        src = SRC / rel
        if not src.exists():
            print(f"MISSING {rel}")
            continue
        dst = OUT / name
        size = save_shot(src, dst)
        kb = dst.stat().st_size / 1024
        total += kb
        print(f"{size[0]}x{size[1]}  {kb:7.1f}KB  {name}")

    for rel, name in SPRITES.items():
        src = SRC / rel
        if not src.exists():
            print(f"MISSING {rel}")
            continue
        dst = OUT / name
        size = save_sprite(src, dst)
        kb = dst.stat().st_size / 1024
        total += kb
        print(f"{size[0]}x{size[1]}  {kb:7.1f}KB  {name}")

    print(f"\n合计 {total/1024:.1f} MB -> {OUT}")


if __name__ == "__main__":
    main()
