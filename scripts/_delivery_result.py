"""配送小游戏：改成用它自己的结算页收尾
1) 结束页加一个「继续」按钮，点了通知外层推进剧情；
2) 两个按钮并排等宽；
3) 外层给这个游戏加 ownResult，不再弹统一弹窗。
"""
from pathlib import Path

root = Path(r"D:\APP\game")

# ---------- 1. delivery.html 结束页 ----------
p = root / "public/minigames/delivery.html"
t = p.read_text(encoding="utf-8")

old_btn = '      <button class="primary" id="restartBtn">再跑一晚 <span class="arrow">↻</span></button>\n'
new_btn = (
    '      <div class="end-actions">\n'
    '        <button class="primary" id="continueBtn">继续 <span class="arrow">→</span></button>\n'
    '        <button class="primary ghostish" id="restartBtn">再跑一晚 <span class="arrow">↻</span></button>\n'
    '      </div>\n'
)
if old_btn in t:
    t = t.replace(old_btn, new_btn, 1)
    print("结束页按钮已加")
else:
    print("结束页按钮没匹配到")

# 样式：并排两列
if ".end-actions" not in t:
    t = t.replace(
        "  .primary{",
        "  .end-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}\n"
        "  .end-actions .primary{width:100%}\n"
        "  .primary.ghostish{background:linear-gradient(120deg,rgba(255,255,255,.10),rgba(255,255,255,.06));color:#ffe0bd;box-shadow:inset 0 0 0 1px rgba(255,190,140,.35)}\n"
        "  .primary{",
        1,
    )
    print("已加 .end-actions 样式")

# 点击「继续」→ 通知外层推进
anchor = "  $('restartBtn').addEventListener('click', startRun);"
if anchor in t:
    t = t.replace(
        anchor,
        "  $('continueBtn').addEventListener('click', () => {\n"
        "    try { parent.postMessage({ source: 'oubujidao-minigame', type: 'advance' }, '*'); } catch (e) {}\n"
        "  });\n" + anchor,
        1,
    )
    print("已接上继续按钮")
else:
    print("没找到 restartBtn 绑定")

p.write_text(t, encoding="utf-8")

# ---------- 2. 外层加 ownResult ----------
sp = root / "src/scenes/StoryPlayer.tsx"
s = sp.read_text(encoding="utf-8")
old = '<HtmlMinigame src="/minigames/delivery.html" title="小吉速递" hint="深夜送外卖 · 在时限内送完最后一单" onDone={minigameDone} />'
new = '<HtmlMinigame src="/minigames/delivery.html" title="小吉速递" hint="深夜送外卖 · 在时限内送完最后一单" onDone={minigameDone} ownResult />'
if old in s:
    s = s.replace(old, new, 1)
    sp.write_text(s, encoding="utf-8")
    print("外层已加 ownResult")
else:
    print("外层那行没匹配到")
