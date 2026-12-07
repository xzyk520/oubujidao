"""overcooked 的结局：去掉「再体验一次夜晚」这张结算卡，只保留旁白字幕；结算交给统一弹窗。"""
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\overcooked.html")
t = p.read_text(encoding="utf-8")

# ① 结局浮层：去掉按钮，改成底部旁白条（不再是"结算卡"）
old = """            <div class="flex justify-center gap-3">
                <button id="btn-replay" class="px-5 py-2 rounded-xl bg-amber-400/90 hover:bg-amber-300 text-stone-950 font-bold text-xs sm:text-sm transition active:scale-95">
                    再体验一次夜晚
                </button>
            </div>
"""
if old in t:
    t = t.replace(old, "")
    print("结算按钮已移除")

t = t.replace(
    'class="hidden opacity-0 fixed top-8 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-lg bg-[#181520]/90 border border-amber-200/25 rounded-3xl p-6 text-center shadow-2xl backdrop-blur-md transition-opacity duration-1000"',
    'class="hidden opacity-0 fixed bottom-[92px] left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-2xl bg-[#181520]/85 border border-amber-200/20 rounded-2xl px-5 py-3 text-center shadow-lg backdrop-blur-sm transition-opacity duration-1000"',
)

# ② 结局时通知外层：交给统一弹窗，不再自己弹结算
old_show = """                    const endOverlay = document.getElementById('ending-overlay');
                    endOverlay.classList.remove('hidden');
                    setTimeout(() => {
                        endOverlay.classList.remove('opacity-0');
                    }, 100);"""
new_show = """                    const endOverlay = document.getElementById('ending-overlay');
                    endOverlay.classList.remove('hidden');
                    setTimeout(() => {
                        endOverlay.classList.remove('opacity-0');
                    }, 100);
                    // 结算交给外层的统一弹窗
                    try {
                        window.parent && window.parent.postMessage({ source: 'oubujidao-minigame', type: 'done' }, '*');
                    } catch (e) {}"""
if old_show in t:
    t = t.replace(old_show, new_show)
    print("已加 done 通知")
else:
    print("没找到结局展示代码")

p.write_text(t, encoding="utf-8")
print("写回完成")
