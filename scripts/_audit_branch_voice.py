"""审计：所有选项分支里的台词，哪些没有配音。

解析 story/*.ts 里 `lines: [...]` 数组内的 d(...) 调用，取出 who/text，再按 voice.ts 的
归一化规则查表；同时支持 voiceKey 显式指定。输出缺失清单。
"""
import json
import re
from pathlib import Path

ROOT = Path(r"D:\APP\game")
STORY = ROOT / "src/story"
VOICE = ROOT / "src/voice.ts"

voice_src = VOICE.read_text(encoding="utf-8")
keys = set(re.findall(r'^\s*"([^"]+)": \{ src:', voice_src, re.M))


def norm(text: str) -> str:
    return re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", text or "")


# 匹配 d('bg', 'who', 'text', {...})：文本里可能有转义引号但这里没有
CALL = re.compile(
    r"d\(\s*'[^']*'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*(?:,\s*\{([^{}]*)\})?\s*\)",
    re.S,
)
LINES = re.compile(r"lines:\s*\[(.*?)\]\s*,\s*\}", re.S)

missing = []
total = 0
for name in sorted(STORY.glob("*.ts")):
    text = name.read_text(encoding="utf-8")
    for block in LINES.finditer(text):
        body = block.group(1)
        for m in CALL.finditer(body):
            who, line, opts = m.group(1), m.group(2), m.group(3) or ""
            total += 1
            vk = re.search(r"voiceKey:\s*'([^']*)'", opts)
            if vk:
                if vk.group(1) not in keys:
                    missing.append((name.name, who, line, "voiceKey 指向不存在的条目"))
                continue
            if who == "小吉" and "tag: '消息'" in opts:
                continue
            key = f"{who}|{norm(line)}"
            if key not in keys:
                missing.append((name.name, who, line, ""))

print("分支台词总数", total, " 缺配音", len(missing))
for f, who, line, note in missing:
    print(f"  {f:10} {who}  「{line}」 {note}")
