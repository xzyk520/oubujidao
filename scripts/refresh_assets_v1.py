"""素材刷新：视频转场、玩家小吉立绘、4.6 哥哥消息（源图已更新）。"""

from pathlib import Path

from PIL import Image

ROOT = Path(".")
SRC = ROOT / "游戏&展览素材" / "游戏素材"

# ---------- 视频 ----------
VIDEOS = {
    "剧情/关卡1-嫉妒/1.9-双屏转场.mp4": "1.9-split.mp4",
    "剧情/关卡1-嫉妒/1.10-水晶转场.mp4": "1.10-crystal.mp4",
    "剧情/关卡2-悲伤/2.9-收集水晶.mp4": "2.9-crystal.mp4",
    "剧情/关卡3-愤怒/3.10-凭什么.mp4": "3.10-breakdown.mp4",
    "剧情/关卡3-愤怒/3.12-收集水晶.mp4": "3.12-crystal.mp4",
    "剧情/关卡4-喜悦/4.8-收集水晶.mp4": "4.8-crystal.mp4",
    "剧情/关卡5-惊喜/5.7-收集水晶.mp4": "5.7-crystal.mp4",
    "剧情/关卡6-平静/6.8-合体.mp4": "6.8-merge.mp4",
}


def copy_videos() -> None:
    out = ROOT / "public" / "assets" / "video"
    out.mkdir(parents=True, exist_ok=True)
    for rel, name in VIDEOS.items():
        src = SRC / rel
        if not src.exists():
            print(f"MISSING {rel}")
            continue
        dst = out / name
        dst.write_bytes(src.read_bytes())
        print(f"video {name}  {dst.stat().st_size/1024/1024:.1f}MB")


# ---------- 玩家小吉立绘 ----------
def export_player_portrait() -> None:
    src = SRC / "人物&水晶" / "小吉" / "玩家小吉-基础.jpg"
    dst = ROOT / "public" / "assets" / "portraits" / "xiaoji-player.webp"
    with Image.open(src) as im:
        im = im.convert("RGBA")
        w, h = im.size
        alpha = im.getchannel("A")
        lo, hi = alpha.getextrema()
        if lo < 250:  # 自带透明通道
            bbox = alpha.getbbox()
            if bbox:
                im = im.crop(bbox)
            w, h = im.size
            im = im.crop((round(w * 0.06), 0, round(w * 0.94), round(h * 0.46)))
        else:
            # 没有透明通道：按比例取头肩
            im = im.crop((round(w * 0.12), round(h * 0.03), round(w * 0.88), round(h * 0.52)))
        w, h = im.size
        target_h = 760
        im = im.resize((round(w * target_h / h), target_h), Image.LANCZOS)
        im.save(dst, "WEBP", quality=88, method=6, alpha_quality=100, exact=True)
        print(f"portrait {dst.name}  {im.size[0]}x{im.size[1]}  {dst.stat().st_size/1024:.1f}KB")


# ---------- 4.6 哥哥消息 ----------
def export_message() -> None:
    src = SRC / "剧情" / "关卡4-喜悦" / "4.6-哥哥消息.png"
    dst = ROOT / "public" / "assets" / "ch4" / "4.6-message.jpg"
    with Image.open(src) as im:
        im = im.convert("RGB")
        w, h = im.size
        im = im.crop((0, 0, w, int(h * 0.96)))
        nw, nh = im.size
        if nw / nh > 16 / 9:
            k = int(round(nh * 16 / 9))
            x = (nw - k) // 2
            im = im.crop((x, 0, x + k, nh))
        else:
            k = int(round(nw * 9 / 16))
            y = (nh - k) // 2
            im = im.crop((0, y, nw, y + k))
        im = im.resize((1920, 1080), Image.LANCZOS)
        im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
        print(f"message  {dst.name}  {dst.stat().st_size/1024:.1f}KB")


if __name__ == "__main__":
    copy_videos()
    export_player_portrait()
    export_message()
