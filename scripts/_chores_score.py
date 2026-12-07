"""chores（下班后的厨房）结局：
把「点击屏幕继续」换成带成绩的结算条 —— 完成 5/5 项 · 用时 mm:ss，
下面给【再来一次 / 继续】两个按钮，点继续直接推进剧情（不再弹统一弹窗）。
"""
import re
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\overcooked.html")
t = p.read_text(encoding="utf-8")

# ---------- 1. 结算条 HTML ----------
old_html = '            <p id="ending-hint" class="hidden text-xs text-amber-300/80 tracking-wide">点击屏幕继续</p>'
new_html = """            <p id="ending-stats" class="hidden text-sm text-amber-200/90 tracking-wide mb-3">完成 0 / 5 项</p>
            <div id="ending-actions" class="hidden flex items-center justify-center gap-3">
                <button id="ending-retry" type="button" class="px-5 py-2 rounded-xl text-sm font-bold bg-white/8 border border-amber-200/25 text-amber-100/90 hover:bg-white/14 transition">
                    再来一次
                </button>
                <button id="ending-continue" type="button" class="px-6 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-amber-400 to-orange-400 text-stone-950 hover:from-amber-300 hover:to-orange-300 transition">
                    继续
                </button>
            </div>"""
if old_html in t:
    t = t.replace(old_html, new_html, 1)
    print("结算条 HTML 已替换")
else:
    print("没找到 ending-hint")

# ---------- 2. 显示时填成绩 + 换成按钮 ----------
old_js_re = re.compile(
    r"\s*// 结算不自动弹：把提示亮出来.*?window\.setTimeout\(function \(\) \{\n\s*document\.addEventListener\('pointerdown', onEndClick, true\);\n\s*\}, 150\);\n\s*\}",
    re.S,
)
new_js = """
                    // 结算：显示这一晚的成绩，点「继续」直接推进剧情
                    const statsEl = document.getElementById('ending-stats');
                    const actionsEl = document.getElementById('ending-actions');
                    if (statsEl) {
                        const doneCount = tasks.filter(function (t) { return t.done; }).length;
                        const secs = Math.max(0, Math.round(elapsedPlayTime));
                        const mm = Math.floor(secs / 60);
                        const ss = String(secs % 60).padStart(2, '0');
                        statsEl.textContent = '完成 ' + doneCount + ' / ' + tasks.length + ' 项 · 用时 ' + mm + ':' + ss;
                        window.setTimeout(function () { statsEl.classList.remove('hidden'); }, 700);
                    }
                    if (actionsEl) {
                        window.setTimeout(function () { actionsEl.classList.remove('hidden'); }, 1100);
                    }
                    const retryBtn = document.getElementById('ending-retry');
                    if (retryBtn && !retryBtn.__bound) {
                        retryBtn.__bound = true;
                        retryBtn.addEventListener('click', function () { location.reload(); });
                    }
                    const contBtn = document.getElementById('ending-continue');
                    if (contBtn && !contBtn.__bound) {
                        contBtn.__bound = true;
                        contBtn.addEventListener('click', function () {
                            try {
                                window.parent && window.parent.postMessage({ source: 'oubujidao-minigame', type: 'advance' }, '*');
                            } catch (e) {}
                        });
                    }"""
m = old_js_re.search(t)
if m:
    t = t[: m.start()] + new_js + t[m.end() :]
    print("结算逻辑已替换")
else:
    print("没匹配到结算逻辑块")

p.write_text(t, encoding="utf-8")
print("写回完成；残留 ending-hint:", t.count("ending-hint"))
