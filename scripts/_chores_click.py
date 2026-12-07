"""chores 结尾：不再自动弹结算框，改成玩家点一下才弹。"""
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\overcooked.html")
t = p.read_text(encoding="utf-8")

# ① 旁白条里加一句「点击屏幕继续」（先隐藏，结局出现时再显示）
old_p = """                而你轻轻退出了小吉的身体，站在餐桌旁、电视机的侧后方，静静看着这一幕。
            </p>
        </div>"""
new_p = """                而你轻轻退出了小吉的身体，站在餐桌旁、电视机的侧后方，静静看着这一幕。
            </p>
            <p id="ending-hint" class="hidden text-xs text-amber-300/80 tracking-wide">点击屏幕继续</p>
        </div>"""
if old_p in t:
    t = t.replace(old_p, new_p)
    print("已加「点击屏幕继续」提示")
else:
    print("旁白条没匹配到")

# ② 去掉自动通知，改成等玩家点击
old_js = """                    // 结算交给外层的统一弹窗：坐下之后缓 1 秒再弹
                    window.setTimeout(function () {
                        try {
                            window.parent && window.parent.postMessage({ source: 'oubujidao-minigame', type: 'done' }, '*');
                        } catch (e) {}
                    }, 1000);"""
new_js = """                    // 结算不自动弹：把提示亮出来，等玩家点一下再通知外层
                    const endHint = document.getElementById('ending-hint');
                    if (endHint) {
                        window.setTimeout(function () { endHint.classList.remove('hidden'); }, 900);
                    }
                    if (!window.__endingClickBound) {
                        window.__endingClickBound = true;
                        const onEndClick = function () {
                            document.removeEventListener('pointerdown', onEndClick, true);
                            try {
                                window.parent && window.parent.postMessage({ source: 'oubujidao-minigame', type: 'done' }, '*');
                            } catch (e) {}
                        };
                        // 下一帧再绑，避免把这一下点击本身算进去
                        window.setTimeout(function () {
                            document.addEventListener('pointerdown', onEndClick, true);
                        }, 150);
                    }"""
if old_js in t:
    t = t.replace(old_js, new_js)
    print("已改成点击触发")
else:
    print("结尾通知那段没匹配到")

p.write_text(t, encoding="utf-8")
print("写回完成")
