"""按标签统计：哪些台词没有配音、哪些是刻意静音。"""
import re
from pathlib import Path

ROOT = Path(r"D:\APP\game")
STORY = ROOT / "src/story"
VOICE = ROOT / "src/voice.ts"

keys = set(re.findall(r'^\s*"([^"]+)": \{ src:', VOICE.read_text(encoding="utf-8"), re.M))
MUTE_TAGS = {"消息", "邮件"}


def norm(t):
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
            in_str, quote = True, ch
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
        prev = text[i - 1] if i else "\n"
        if prev not in " \n\t[,(:":
            i += 2
            continue
        depth, j = 0, i + 1
        while j < len(text):
            c = text[j]
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    break
            j += 1
        args = split_args(text[i + 2 : j])
        i = j + 1
        if len(args) < 3:
            continue
        who, line = literal(args[1]), literal(args[2])
        if who is None or line is None:
            continue
        opts = args[3] if len(args) > 3 else ""
        tag = re.search(r"tag:\s*'([^']*)'", opts)
        rows.append((f.name, who, line, tag.group(1) if tag else "", opts))

mute, missing = [], []
for f, who, line, tag, opts in rows:
    vk = re.search(r"voiceKey:\s*'([^']*)'", opts)
    has = (vk.group(1) in keys) if vk else (f"{who}|{norm(line)}" in keys)
    if has:
        continue
    if tag in MUTE_TAGS:
        mute.append((f, who, line, tag))
    else:
        missing.append((f, who, line, tag))

print("台词总数", len(rows))
print("有配音", len(rows) - len(mute) - len(missing))
print("刻意静音（消息/邮件）", len(mute))
print("真正缺配音", len(missing))
for f, who, line, tag in missing:
    print("  缺:", f, who, "「" + line[:30] + "」", tag)
