from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image

src = Path("游戏&展览素材/游戏素材/人物&水晶/小吉/玩家小吉-基础.jpg")
dst = Path("public/assets/portraits/xiaoji-player.webp")

im = Image.open(src).convert("RGB")
a = np.array(im).astype(np.int16)
h, w, _ = a.shape

# 近白 = 背景候选
near_white = (a[:, :, 0] > 238) & (a[:, :, 1] > 238) & (a[:, :, 2] > 238)

# 从四边泛洪，只有连到画布边缘的白才算背景（保住衣服上的白）
visited = np.zeros((h, w), dtype=bool)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if near_white[y, x] and not visited[y, x]:
            visited[y, x] = True
            q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if near_white[y, x] and not visited[y, x]:
            visited[y, x] = True
            q.append((y, x))

while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and near_white[ny, nx] and not visited[ny, nx]:
            visited[ny, nx] = True
            q.append((ny, nx))

alpha = np.where(visited, 0, 255).astype(np.uint8)
rgba = im.convert("RGBA")
rgba.putalpha(Image.fromarray(alpha))

bbox = rgba.getchannel("A").getbbox()
if bbox:
    rgba = rgba.crop(bbox)
nw, nh = rgba.size
rgba = rgba.crop((round(nw * 0.05), 0, round(nw * 0.95), round(nh * 0.48)))
nw, nh = rgba.size
target = 760
rgba = rgba.resize((round(nw * target / nh), target), Image.LANCZOS)
rgba.save(dst, "WEBP", quality=88, method=6, alpha_quality=100, exact=True)
print("saved", rgba.size, f"{dst.stat().st_size/1024:.1f}KB")
