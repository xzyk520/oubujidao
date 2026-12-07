"""chores 结尾：坐下之后再等 1 秒才弹结算框；同时去掉那段「看到结算面板就立刻通知」的通用轮询。"""
import re
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\overcooked.html")
t = p.read_text(encoding="utf-8")

# ① 立即通知 → 延迟 1 秒
old = """                    // 结算交给外层的统一弹窗
                    try {
                        window.parent && window.parent.postMessage({ source: 'oubujidao-minigame', type: 'done' }, '*');
                    } catch (e) {}"""
new = """                    // 结算交给外层的统一弹窗：先坐下、缓 1 秒再弹
                    window.setTimeout(function () {
                        try {
                            window.parent && window.parent.postMessage({ source: 'oubujidao-minigame', type: 'done' }, '*');
                        } catch (e) {}
                    }, 1000);"""
if old in t:
    t = t.replace(old, new)
    print("已改成延迟 1 秒")
else:
    print("没找到立即通知那段")

# ② 去掉通用轮询（它看到结算面板就会立刻 post done，抢在 1 秒之前）
pat = re.compile(r"\(function \(\) \{.*?type: 'done', note: 'overcooked'.*?\}\)\(\);", re.S)
m = pat.search(t)
if m:
    t = t[: m.start()] + "// 通用「看到结算面板就通知」的轮询已移除：这里自己控制触发时机" + t[m.end():]
    print("通用轮询已移除")
else:
    print("没找到通用轮询")

p.write_text(t, encoding="utf-8")
print("写回完成")
