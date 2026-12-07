"""清理分镜数据：去掉已废弃的 sprite 字段，并给第一关的台词补上表情。"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = [ROOT / "src" / "story" / "prologue.ts", ROOT / "src" / "story" / "ch1.ts"]

MOODS = {
    "快点！你怎么这么慢！": "开心",
    "那你追上我呀！": "开心",
    "你又输了！": "开心",
    "好啊，明天也不等你！": "开心",
    "哪里？": "疑惑",
    "对了，我昨天又改了一下我们画的房子！": "开心",
    "一言为定！": "开心",
    "当然啊。": "开心",
    "又没坏。": "开心",
    "你也要好好加油啊。以后说不定我们还能在一个城市工作呢。": "开心",
    "明天再比一次。": "喜悦",
    "如果窗户放这里，阳光就能照进整个客厅了。": "喜悦",
    "以后就把它建出来。": "喜悦",
    "知道了。": "平静",
    "嗯。": "平静",
    "我为你高兴。": "悲伤",
}

BLOCK = """
/* 说话时的表情。没写进这张表的台词走「基础」。 */
const MOODS: Record<string, string> = {
%s
}

for (const step of CHAPTER_1) {
  if (step.text && MOODS[step.text]) step.mood = MOODS[step.text]
}
"""


def strip_sprite(text: str) -> str:
    text = re.sub(r"\n[ \t]*sprite: (?:true|false),", "", text)
    text = re.sub(r", sprite: (?:true|false)(?=[\s,}])", "", text)
    return text


def main() -> None:
    for path in FILES:
        src = path.read_text(encoding="utf-8")
        before = src.count("sprite")
        src = strip_sprite(src)
        after = src.count("sprite")
        path.write_text(src, encoding="utf-8")
        print(f"{path.name}: sprite 字段 {before} -> {after}")

    ch1 = ROOT / "src" / "story" / "ch1.ts"
    src = ch1.read_text(encoding="utf-8")
    if "const MOODS" not in src:
        rows = "\n".join(f"  '{k}': '{v}'," for k, v in MOODS.items())
        src = src.rstrip() + "\n" + BLOCK % rows
        ch1.write_text(src, encoding="utf-8")
        print("ch1.ts: 已追加表情表")
    else:
        print("ch1.ts: 表情表已存在，跳过")


if __name__ == "__main__":
    main()
