"""第五章森林段：
1) 进森林那一步放「森林脚步声」，直到玩家点击；
2) 5.6 起环境音换成「森林」，去掉吉他；
3) 选项文案去掉「其实」（含对应分支台词）。
"""
from pathlib import Path

root = Path(r"D:\APP\game")

# ---------- sfx.ts：新环境音 + 新音效 ----------
p = root / "src/sfx.ts"
s = p.read_text(encoding="utf-8")
if "'forest'" not in s:
    s = s.replace("  | 'trafficFlow'", "  | 'trafficFlow'\n  | 'forestSteps'", 1)
if "forest: '/sfx/forest.mp3'" not in s:
    s = s.replace("  traffic: '/sfx/traffic.mp3',", "  traffic: '/sfx/traffic.mp3',\n  forest: '/sfx/forest.mp3',", 1)
if "forestSteps: '/sfx/forest-steps.mp3'" not in s:
    s = s.replace("  trafficFlow: '/sfx/traffic-flow.mp3',", "  trafficFlow: '/sfx/traffic-flow.mp3',\n  forestSteps: '/sfx/forest-steps.mp3',", 1)
if "forest: 0." not in s:
    s = s.replace("  market: 0.16,", "  market: 0.16,\n  forest: 0.30,", 1)
if "name === 'forestSteps'" not in s:
    s = s.replace(
        "name === 'trafficFlow' ? 0.55 : 0.6",
        "name === 'trafficFlow' ? 0.55 : name === 'forestSteps' ? 0.5 : 0.6",
        1,
    )
p.write_text(s, encoding="utf-8")
print("sfx.ts 已更新")

# ---------- ch5.ts ----------
p = root / "src/story/ch5.ts"
s = p.read_text(encoding="utf-8")

old87 = "  { bg: img('5.5-forest.jpg'), sec: '5.5', wait: 2400, amb: 'balcony', hit: 'steps' },"
new87 = "  { bg: img('5.5-forest.jpg'), sec: '5.5', wait: 2400, amb: 'balcony' },"
if old87 in s:
    s = s.replace(old87, new87, 1)
    print("5.5 空的脚步音效已去掉")

old88 = "  d('5.5-forest.jpg', '室友B', '哇……'),"
new88 = "  // 进森林：脚步声一直响到玩家点击这一句\n  d('5.5-forest.jpg', '室友B', '哇……', { hit: 'forestSteps' }),"
if old88 in s:
    s = s.replace(old88, new88, 1)
    print("「哇……」已挂上森林脚步声")

old101 = "  { bg: img('5.6-night.jpg'), sec: '5.6' },"
new101 = "  { bg: img('5.6-night.jpg'), sec: '5.6', amb: 'forest' },"
if old101 in s:
    s = s.replace(old101, new101, 1)
    print("5.6 起换成森林环境音")

old102 = "  d('5.6-night.jpg', '小岛', '我看你那天挺开心的。', { amb: 'guitar' }),"
new102 = "  d('5.6-night.jpg', '小岛', '我看你那天挺开心的。'),"
if old102 in s:
    s = s.replace(old102, new102, 1)
    print("吉他环境音已去掉")

for a, b in [
    ("label: '其实我挺讨厌意外的。'", "label: '我挺讨厌意外的。'"),
    ("d('5.6-night.jpg', '小吉', '其实我挺讨厌意外的。'", "d('5.6-night.jpg', '小吉', '我挺讨厌意外的。'"),
]:
    if a in s:
        s = s.replace(a, b, 1)
        print("文案已改:", b[:24])

p.write_text(s, encoding="utf-8")
