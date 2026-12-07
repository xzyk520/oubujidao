import re
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\overcooked.html")
text = p.read_text(encoding="utf-8")

# ① 把右侧待办卡片从顶部栏里摘出来，改成左下角的固定卡片
start = text.find("<!-- 右侧：动态待办清单 -->")
list_marker = text.find("<!-- 任务项由 JS 动态填充 -->")
if start != -1 and list_marker != -1 and list_marker > start:
    # 卡片结束：任务项注释之后的 </ul> 和 </div>
    ul_close = text.find("</ul>", list_marker)
    card_close = text.find("</div>", ul_close)
    end = card_close + len("</div>")
    removed = text[start:end]
    assert "<ul id=\"task-list\"" in removed and "task-counter" in removed
    text = text[:start] + text[end:]
    print("旧卡片已移除，长度", len(removed))

new_card = """
            <!-- 左下角：动态待办清单（挪出房间区域，别挡住书桌/电视这些物件） -->
            <div id="todo-card" class="pointer-events-auto fixed left-3 sm:left-5 bottom-[104px] sm:bottom-[116px] bg-[#1d1924]/72 backdrop-blur-sm border border-amber-200/20 p-2.5 rounded-xl shadow-lg w-[196px] sm:w-[212px]">
                <div class="flex items-center justify-between mb-1.5 pb-1 border-b border-amber-100/10">
                    <span class="text-[11px] font-bold text-amber-200 flex items-center gap-1">
                        <span>📋</span> 小吉的晚间待办
                    </span>
                    <span id="task-counter" class="text-[11px] text-amber-300/80 font-medium">0 / 5</span>
                </div>
                <ul id="task-list" class="space-y-1 text-[11px] leading-snug">
                    <!-- 任务项由 JS 动态填充 -->
                </ul>
            </div>
"""

# 插到「顶部栏」那层的 </div> 之后
anchor = text.find("<!-- 底部操作提示与移动端虚拟交互键 -->")
if anchor != -1:
    text = text[:anchor] + new_card.lstrip("\n") + "\n" + text[anchor:]
    print("新卡片已插入")

# ② 观察者：不再绘制
draw_old = """            // 11. 绘制结局中脱离身体的玩家视角观察者
            if (playerSpirit.active) {
                drawPlayerSpirit(time);
            }
"""
if draw_old in text:
    text = text.replace(draw_old, "")
    print("观察者绘制已移除")

# ③ 观察者不再移动：目标点设成脚下，直接进结尾
text = text.replace("playerSpirit.targetX = 228;", "playerSpirit.targetX = playerSpirit.x; // 观察者动画已移除")
text = text.replace("playerSpirit.targetY = 492;", "playerSpirit.targetY = playerSpirit.y; // 观察者动画已移除")

p.write_text(text, encoding="utf-8")
print("写回完成")
