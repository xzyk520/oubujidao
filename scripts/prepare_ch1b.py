"""第一关后半段（1.4–1.11）素材。"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "游戏&展览素材" / "游戏素材" / "剧情" / "关卡1-嫉妒"
OUT = ROOT / "public" / "assets" / "ch1"

SHOTS = {
    "1.4-宿舍玩游戏.png": "1.4-dorm.jpg",
    "1.6-积分榜.png": "1.6-rank.jpg",
    "1.6-朋友圈.png": "1.6-moments.jpg",
    "1.6-未回的消息.png": "1.6-chat.jpg",
    "1.7-小吉的出租屋.png": "1.7-room.jpg",
    "1.8-关掉电视.png": "1.8-tvoff.jpg",
    "1.8-采访.png": "1.8-interview.jpg",
    "1.8-领奖.png": "1.8-award.jpg",
    "1.9-小偶的宿舍.png": "1.9-dorm.jpg",
    "1.9-双屏小偶（左）.png": "1.9-left.jpg",
    "1.9-双屏小吉（右）.png": "1.9-right.jpg",
    "1.10-收集嫉妒水晶.png": "1.10-crystal.jpg",
}

# 竖版手机界面单独处理，压到 900 高
PHONES = {
    "1.6-积分榜.png": "phone-rank.jpg",
    "1.6-朋友圈.png": "phone-moments.jpg",
    "1.6-未回的消息.png": "phone-chat.jpg",
}


def main() -> None:
    total = 0.0
    for name, out in SHOTS.items():
        src = SRC / name
        if not src.exists():
            print(f"MISSING {name}")
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            if im.width > 1920:
                im = im.resize((1920, round(im.height * 1920 / im.width)), Image.LANCZOS)
            # 生成图右下角有水印，导出时就裁掉，免得后面重新生成又把它带回来
            w, h = im.size
            im = im.crop((0, 0, w, int(h * 0.96)))
            nw, nh = im.size
            keep = int(round(nw * 9 / 16)) if nw / nh > 16 / 9 else nh
            if nw / nh > 16 / 9:
                im = im.crop(((nw - int(nh * 16 / 9)) // 2, 0, (nw + int(nh * 16 / 9)) // 2, nh))
            im = im.resize((1920, 1080), Image.LANCZOS)
            dst = OUT / out
            im.save(dst, "JPEG", quality=88, optimize=True, progressive=True)
            kb = dst.stat().st_size / 1024
            total += kb
            print(f"{im.width:4}x{im.height:<4} {kb:7.1f}KB {out}")

    for name, out in PHONES.items():
        src = SRC / name
        with Image.open(src) as im:
            im = im.convert("RGB")
            # 生成图右下角带「豆包AI生成」水印，裁掉底部 5% 去掉它
            im = im.crop((0, 0, im.width, round(im.height * 0.95)))
            im = im.resize((round(im.width * 900 / im.height), 900), Image.LANCZOS)
            dst = OUT / out
            im.save(dst, "JPEG", quality=86, optimize=True, progressive=True)
            kb = dst.stat().st_size / 1024
            total += kb
            print(f"{im.width:4}x{im.height:<4} {kb:7.1f}KB {out}")

    print(f"\n合计 {total / 1024:.1f} MB -> {OUT}")


if __name__ == "__main__":
    main()
