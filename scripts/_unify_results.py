"""把各个小游戏自带的结算卡删掉，统一交给 StoryPlayer 的弹窗结算。

做法：
1. 删掉 `{over && ( ... )}` 这块结算卡 JSX（花括号配平后整块移除）；
2. 在组件里加一条 effect：`over` 变 true 就调 `onDone()`（不带参数），
   父层看到「游戏演完但玩家没点」就会弹出统一框；
3. 需要的话补上 useEffect 引入。
"""
import re
from pathlib import Path

SCENES = Path(r"D:\APP\game\src\scenes")
FILES = ["BikeGame.tsx", "ColorTiles.tsx", "WindowFind.tsx", "OfficeWalk.tsx", "DeliveryRun.tsx", "ScooterRun.tsx", "StationRush.tsx"]

GUARD = "  // 结算交给统一的「游戏结束」弹窗，这里只负责通知父层\n  useEffect(() => {\n    if (over) onDone()\n    // eslint-disable-next-line react-hooks/exhaustive-deps\n  }, [over])\n"


def strip_block(text, marker="{over && ("):
    start = text.find(marker)
    if start == -1:
        return text, False
    # 从这行的行首开始删
    line_start = text.rfind("\n", 0, start) + 1
    i = text.find("{", start)
    depth = 0
    while i < len(text):
        ch = text[i]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                break
        i += 1
    end = i + 1
    # 吃掉尾随换行
    while end < len(text) and text[end] in "\r\n":
        end += 1
    return text[:line_start] + text[end:], True


for name in FILES:
    p = SCENES / name
    text = p.read_text(encoding="utf-8")
    if GUARD in text:
        print(f"{name:16} 已处理过，跳过")
        continue
    text, ok = strip_block(text)
    if not ok:
        print(f"{name:16} 没找到结算卡")
        continue
    # 找 over 的声明行，插在它下面
    m = re.search(r"^\s*const \[over, setOver\] = useState[^\n]*\n", text, re.M)
    if not m:
        print(f"{name:16} 没找到 over 声明")
        continue
    text = text[: m.end()] + GUARD + text[m.end():]
    # 补 useEffect 引入
    if not re.search(r"import \{[^}]*useEffect", text):
        text = re.sub(r"import \{([^}]*)\} from 'react'", lambda mm: "import {" + mm.group(1).rstrip() + ", useEffect } from 'react'", text, count=1)
    p.write_text(text, encoding="utf-8")
    print(f"{name:16} 结算卡已删 + 加了 over→onDone 的 effect")
