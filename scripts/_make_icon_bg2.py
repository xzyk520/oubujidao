"""应用图标：深色圆角底 + 小岛立绘（1024 PNG 与多尺寸 ICO）。
纯透明版另存为 electron/icon-plain.png，需要时可直接换回。
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(r"D:\APP\game")
S = 1024
radius = int(S * 0.22)

plain = Image.open(ROOT / "electron/icon-plain.png").convert("RGBA")

# 底色：竖向渐变 + 圆角遮罩
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=radius, fill=255)

grad = Image.new("RGB", (1, S))
for y in range(S):
    t = y / (S - 1)
    grad.putpixel((0, y), (int(15 + 11 * t), int(21 + 17 * t), int(28 + 20 * t)))
grad = grad.resize((S, S))

icon = Image.new("RGBA", (S, S), (0, 0, 0, 0))
icon.paste(grad, (0, 0), mask)

# 角色：缩到 82%，底部对齐，留出边距
inner = int(S * 0.82)
sprite = plain.resize((inner, inner), Image.LANCZOS)
icon.alpha_composite(sprite, ((S - inner) // 2, int(S * 0.07)))

icon.save(ROOT / "electron/icon.png", "PNG")
print("electron/icon.png 已生成（深色圆角底，无水印光斑）")

sizes = [16, 24, 32, 48, 64, 128, 256]
frames = [icon.resize((s, s), Image.LANCZOS) for s in sizes]
frames[-1].save(
    ROOT / "electron/icon.ico",
    format="ICO",
    sizes=[(s, s) for s in sizes],
    append_images=frames[:-1],
)
print("electron/icon.ico 已生成", sizes)

icon.resize((256, 256), Image.LANCZOS).save(ROOT / "public/icon.png", "PNG")
print("public/icon.png 已生成")
