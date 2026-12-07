"""同步更新后的 1.9-小偶的宿舍.png → public/assets/ch1/1.9-dorm.jpg

沿用项目一贯的导出规格：1920 宽、JPEG quality 88、optimize + progressive。
先备份旧图，便于对比/回滚。
"""
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(r"D:\APP\game")
SRC = ROOT / "游戏&展览素材/游戏素材/剧情/关卡1-嫉妒/1.9-小偶的宿舍.png"
DST = ROOT / "public/assets/ch1/1.9-dorm.jpg"
BAK = ROOT / "scripts/_asset_backup/1.9-dorm.jpg"

BAK.parent.mkdir(parents=True, exist_ok=True)
if DST.exists() and not BAK.exists():
    shutil.copy2(DST, BAK)
    print("旧图已备份 →", BAK.name)

with Image.open(SRC) as im:
    im = im.convert("RGB")
    if im.width > 1920:
        im = im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS)
    im.save(DST, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"写入 {DST.name}  {im.size[0]}×{im.size[1]}  {DST.stat().st_size/1024:.1f}KB")
