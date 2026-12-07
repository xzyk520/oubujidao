"""用「小岛」立绘做应用图标：
1) 裁到内容、补成正方形（留 12% 边距），导出 electron/icon.png（1024）
2) 生成多尺寸 electron/icon.ico（16~256）
3) 顺手给网页版做一个 favicon：public/icon.png（256）
"""
from pathlib import Path

from PIL import Image

ROOT = Path(r"D:\APP\game")
SRC = ROOT / "scripts/_icon_src.webp"

im = Image.open(SRC).convert("RGBA")
alpha = im.getchannel("A")
bbox = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
print("内容包围盒", bbox)

content = im.crop(bbox)
cw, ch = content.size
side = int(max(cw, ch) * 1.24)          # 12% 边距
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
canvas.paste(content, ((side - cw) // 2, (side - ch) // 2), content)

icon_png = canvas.resize((1024, 1024), Image.LANCZOS)
(ROOT / "electron").mkdir(exist_ok=True)
icon_png.save(ROOT / "electron/icon.png", "PNG")
print("electron/icon.png 1024×1024")

sizes = [16, 24, 32, 48, 64, 128, 256]
frames = [icon_png.resize((s, s), Image.LANCZOS) for s in sizes]
frames[-1].save(
    ROOT / "electron/icon.ico",
    format="ICO",
    sizes=[(s, s) for s in sizes],
    append_images=frames[:-1],
)
print("electron/icon.ico", sizes)

(ROOT / "public").mkdir(exist_ok=True)
icon_png.resize((256, 256), Image.LANCZOS).save(ROOT / "public/icon.png", "PNG")
print("public/icon.png 256×256")

for p in ["electron/icon.png", "electron/icon.ico", "public/icon.png"]:
    f = ROOT / p
    print(p, round(f.stat().st_size / 1024, 1), "KB")
