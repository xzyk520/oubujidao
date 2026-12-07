"""1.10 段：导出更新后的收集水晶图，并把该段背景从 1.8-tvoff 换成它。"""
import re
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(r"D:\APP\game")
SRC = ROOT / "游戏&展览素材/游戏素材/剧情/关卡1-嫉妒/1.10-收集嫉妒水晶.png"
DST = ROOT / "public/assets/ch1/1.10-crystal.jpg"
BAK = ROOT / "scripts/_asset_backup/1.10-crystal.jpg"

BAK.parent.mkdir(parents=True, exist_ok=True)
if DST.exists():
    shutil.copy2(DST, BAK)
    print("旧水晶图已备份")

with Image.open(SRC) as im:
    im = im.convert("RGB")
    im.save(DST, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"写入 {DST.name}  {im.size[0]}×{im.size[1]}  {DST.stat().st_size/1024:.1f}KB")

# 1.10 段（第 180~215 行）的背景换成新图
story = ROOT / "src/story/ch1b.ts"
lines = story.read_text(encoding="utf-8").splitlines()
changed = 0
for i in range(179, 216):          # 0-based 179..215 → 第180~216行
    if i < len(lines) and "1.8-tvoff.jpg" in lines[i]:
        lines[i] = lines[i].replace("1.8-tvoff.jpg", "1.10-crystal.jpg")
        changed += 1
story.write_text("\n".join(lines) + "\n", encoding="utf-8")
print("替换背景行数", changed)
