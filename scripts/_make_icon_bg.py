"""给图标加一层深色圆角底：浅色透明的小岛在任务栏/小尺寸下更容易看清。
同时保留一版纯透明的（electron/icon-plain.png）方便随时换回。
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(r"D:\APP\game")
src = ROOT / "electron/icon.png"          # 上一步生成的透明版（1024，含 12% 边距）
plain = Image.open(src).convert("RGBA")

# 纯透明版留档
(ROOT / "electron/icon-plain.png").write_bytes(src.read_bytes())

S = 1024
bg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
draw = ImageDraw.Draw(bg)

# 圆角矩形底：#0f151c → #1a2630 的竖向渐变
radius = int(S * 0.22)
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=radius, fill=255)
grad = Image.new("RGB", (1, S))
for y in range(S):
    t = y / (S - 1)
    grad.putpixel(
        (0, y),
        (
            int(15 + (26 - 15) * t),
            int(21 + (38 - 21) * t),
            int(28 + (48 - 28) * t),
        ),
    )
grad = grad.resize((S, S))
bg.paste(grad, (0, 0), mask)

# 顶部一点微光，避免整块死黑
glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([int(S * 0.16), int(-S * 0.22), int(S * 0.84), int(S * 0.42)], fill=(120, 190, 200, 46))
bg = Image.alpha_composite(bg, glow)

# 把角色缩小一点放上去（留出呼吸感）
inner = int(S * 0.84)
sprite = plain.resize((inner, inner), Image.LANCZOS)
bg.alpha_composite(sprite, ((S - inner) // 2, int(S * 0.06)))

bg.save(ROOT / "electron/icon.png", "PNG")
print("electron/icon.png 已加圆角深色底")

sizes = [16, 24, 32, 48, 64, 128, 256]
frames = [bg.resize((s, s), Image.LANCZOS) for s in sizes]
frames[-1].save(ROOT / "electron/icon.ico", format="ICO", sizes=[(s, s) for s in sizes], append_images=frames[:-1])
print("electron/icon.ico 已重建", sizes)

bg.resize((256, 256), Image.LANCZOS).save(ROOT / "public/icon.png", "PNG")
print("public/icon.png 已更新")
