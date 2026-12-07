"""全量审计：story 里所有 d('bg','who','text', opts) 台词，哪些没有配音。

用配平括号切分参数，避免被 opts 里的嵌套对象干扰。
"""
import json
import re
from pathlib import Path

ROOT = Path(r"D:\APP\game")
STORY = ROOT / "src/story"
VOICE = ROOT / "src/voice.ts"

voice_src = VOICE.read_text(encoding="utf-8")
keys = set(re.findall(r'^\s*"([^"]+)": \{ src:', voice_src, re.M))


def norm(t: str) -> str:
    return re.sub(r"[^\u4e00-\u9fa5A-Za-z0-9]", "", t or "")


def split_args(s):
    args, depth, cur, in_str, quote = [], 0, "", False, ""
    for ch in s:
        if in_str:
            cur += ch
            if ch == quote and not cur.endswith("\\" + quote):
                in_str = False
            continue
        if ch in "'\"":
            in_str = True
            quote = ch
            cur += ch
            continue
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        if ch == "," and depth == 0:
            args.append(cur.strip())
            cur = ""
            continue
        cur += ch
    if cur.strip():
        args.append(cur.strip())
    return args


def literal(arg):
    m = re.fullmatch(r"'([^']*)'", arg.strip(), re.S)
    return m.group(1) if m else None


rows = []
for f in sorted(STORY.glob("*.ts")):
    text = f.read_text(encoding="utf-8")
    i = 0
    while True:
        i = text.find("d(", i)
        if i == -1:
            break
        # 前面必须是行首空白或 [, (，避免匹配到别的标识符
        prev = text[i - 1] if i else "\n"
        if prev not in " \n\t[,(:":
            i += 2
            continue
        depth = 0
        j = i + 1
        while j < len(text):
            c = text[j]
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    break
            j += 1
        inner = text[i + 2 : j]
        args = split_args(inner)
        i = j + 1
        if len(args) < 3:
            continue
        who = literal(args[1])
        line = literal(args[2])
        if who is None or line is None:
            continue
        opts = args[3] if len(args) > 3 else ""
        rows.append((f.name, who, line, opts))

missing = []
for f, who, line, opts in rows:
    vk = re.search(r"voiceKey:\s*'([^']*)'", opts)
    if vk:
        if vk.group(1) not in keys:
            missing.append((f, who, line, "voiceKey 缺失"))
        continue
    if "tag: '消息'" in opts or "tag: '内心'" in opts or "tag: '自言自语'" in opts:
        continue
    if f"{who}|{norm(line)}" not in keys:
        missing.append((f, who, line, ""))

print("台词总数", len(rows), " 缺配音", len(missing))
for f, who, line, note in missing:
    print(f"  {f:9} {who:6} 「{line[:40]}」 {note}")
