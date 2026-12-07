"""chores 结局：删掉晚间新闻字幕条，把旁白条下移到原新闻位置。"""
import re
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\overcooked.html")
t = p.read_text(encoding="utf-8")

# ① 删掉整块新闻字幕条
start = t.find("<!-- 晚间新闻字幕条（结局演出专用） -->")
if start != -1:
    end = t.find("</div>", t.find('id="news-subtitle"', start))
    end = t.find("</div>", end + 6) + len("</div>")
    # 吃掉尾随空行
    while end < len(t) and t[end] in "\r\n":
        end += 1
    t = t[:start] + t[end:]
    print("新闻字幕条已删除")
else:
    print("没找到新闻字幕条")

# ② 旁白条下移到原新闻条的位置（bottom-6）
t = t.replace(
    'class="hidden opacity-0 fixed bottom-[92px] left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-2xl bg-[#181520]/85 border border-amber-200/20 rounded-2xl px-5 py-3 text-center shadow-lg backdrop-blur-sm transition-opacity duration-1000"',
    'class="hidden opacity-0 fixed bottom-6 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-2xl bg-[#181520]/88 border border-amber-200/20 rounded-2xl px-5 py-4 text-center shadow-2xl backdrop-blur-md transition-opacity duration-1000"',
)

# ③ 新闻相关的脚本调用（显示/隐藏/轮播）→ 全部去掉
t = re.sub(r"\n\s*const newsBar = document\.getElementById\('ending-news-bar'\);\n\s*newsBar\.classList\.remove\('hidden'\);", "", t)
t = re.sub(r"\n\s*document\.getElementById\('ending-news-bar'\)\.classList\.add\('hidden'\);", "", t)
t = re.sub(r"\n\s*document\.getElementById\('ending-news-bar'\)\.classList\.remove\('hidden'\);", "", t)

p.write_text(t, encoding="utf-8")
print("写回完成，剩余 news 引用:", t.count("ending-news-bar"))
