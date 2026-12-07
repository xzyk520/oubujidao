"""给各个小游戏自己的结算卡加上「再来一次」按钮（重开由 StoryPlayer 的 gameRun 负责）。"""
import re
from pathlib import Path

SCENES = Path(r"D:\APP\game\src\scenes")

# 文件名 → 组件属性类型那一行怎么改
TARGETS = {
    "BikeGame.tsx": ("{ onDone }: { onDone: () => void }", "{ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }"),
    "DeliveryRun.tsx": ("{ onDone }: { onDone: () => void }", "{ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }"),
    "OfficeWalk.tsx": ("{ onDone }: { onDone: () => void }", "{ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }"),
    "ScooterRun.tsx": ("{ onDone }: { onDone: () => void }", "{ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }"),
    "StationRush.tsx": ("{ onDone }: { onDone: () => void }", "{ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }"),
    "WindowFind.tsx": ("{ onDone }: { onDone: () => void }", "{ onDone, onRestart }: { onDone: () => void; onRestart?: () => void }"),
    "ColorTiles.tsx": ("interface Props {\n  onDone: () => void\n}", "interface Props {\n  onDone: () => void\n  onRestart?: () => void\n}"),
}

BUTTON_RE = re.compile(
    r'(?P<indent>[ \t]*)<button type="button" className="btn btn--primary" onClick=\{onDone\}>'
)

report = []
for name, (old_sig, new_sig) in TARGETS.items():
    p = SCENES / name
    text = p.read_text(encoding="utf-8")
    if "onRestart" in text:
        report.append((name, "已有 onRestart，跳过"))
        continue
    # 1) 签名
    if name == "ColorTiles.tsx":
        if old_sig not in text:
            report.append((name, "Props 段没匹配"))
            continue
        text = text.replace(old_sig, new_sig, 1)
        text = text.replace("export function ColorTiles({ onDone }: Props)", "export function ColorTiles({ onDone, onRestart }: Props)", 1)
    else:
        if old_sig not in text:
            report.append((name, "签名没匹配"))
            continue
        text = text.replace(old_sig, new_sig, 1)

    # 2) 在「继续」按钮前插入「再来一次」
    m = BUTTON_RE.search(text)
    if not m:
        report.append((name, "结算按钮没匹配"))
        continue
    indent = m.group("indent")
    insert = (
        f"{indent}{{onRestart && (\n"
        f"{indent}  <button type=\"button\" className=\"btn\" onClick={{onRestart}}>\n"
        f"{indent}    再来一次\n"
        f"{indent}  </button>\n"
        f"{indent})}}\n"
    )
    text = text[: m.start()] + insert + text[m.start():]
    p.write_text(text, encoding="utf-8")
    report.append((name, "已加按钮"))

for name, msg in report:
    print(f"{name:18} {msg}")
