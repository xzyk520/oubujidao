"""给所有「手机消息」（tag: '消息'）的台词补上手机提示音 hit: 'message'。

规则：对每处 `tag: '消息'`，找到它所在的对象（最近的 `{` 与其配对的 `}`），
如果这段里已经有 `hit:` 就跳过，否则就地插入 `hit: 'message'`。
"""
import re
from pathlib import Path

STORY = Path(r"D:\APP\game\src\story")
files = ["ch1.ts", "ch1b.ts", "ch2.ts", "ch3.ts", "ch4.ts", "ch5.ts", "ch6.ts", "prologue.ts"]

TAG = "tag: '消息'"


def object_span(text, pos):
    """返回包含 pos 的最近对象的 (start, end) 闭区间索引。"""
    start = text.rfind("{", 0, pos)
    if start == -1:
        return None
    depth = 0
    i = start
    while i < len(text):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                return start, i
        i += 1
    return None


total_added = 0
for name in files:
    p = STORY / name
    text = p.read_text(encoding="utf-8")
    added = 0
    idx = 0
    while True:
        pos = text.find(TAG, idx)
        if pos == -1:
            break
        span = object_span(text, pos)
        if span:
            start, end = span
            body = text[start : end + 1]
            if "hit:" not in body:
                insert_at = pos + len(TAG)
                text = text[:insert_at] + ", hit: 'message'" + text[insert_at:]
                added += 1
                idx = insert_at + len(", hit: 'message'")
                continue
        idx = pos + len(TAG)
    if added:
        p.write_text(text, encoding="utf-8")
    print(f"{name:12} 新增 {added} 处")
    total_added += added

print("合计", total_added)
