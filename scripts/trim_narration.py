"""压缩旁白密度：把连续的说明性短句合并，减少"纯叙述"停顿。"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORY = ROOT / "src" / "story"

PAIRS = {
    "prologue.ts": [
        (
            """  say('study.jpg', '画面渐渐清晰。你站在一间很小的房间里。窗外是夜里，屋里只有台灯亮着。'),
  say('study.jpg', '你低下头，看着自己的双手，又抬起手掌——像是在确认自己还在。'),
  say('study.jpg', '你抬起头。窗户玻璃上，映出的是长大后的自己。'),
  say('study.jpg', '书桌前坐着一个孩子。他埋头写着什么，没有回头。'),
  say('study.jpg', '桌上堆着课本和练习册。房间里只剩下挂钟秒针走动的声音。'),""",
            """  say('study.jpg', '画面渐渐清晰。你站在一间很小的房间里。窗外是夜里，屋里只有台灯亮着。'),
  say('study.jpg', '你低下头看自己的双手——是梦里的自己。抬头时，窗玻璃上映出的却是长大后的脸。'),
  say('study.jpg', '书桌前坐着一个孩子，埋头写着什么，没有回头。房间里只剩下挂钟的秒针声。'),""",
        ),
    ],
    "ch1.ts": [
        (
            """  say('1.1-study.jpg', '白光散去。你站在童年时的房间里。', {
    fadeIn: 'white',
    fadeMs: 1100,
    letterbox: true,
    loop: 'tick',
  }),
  say('1.1-study.jpg', '桌上摆着熟悉的课本和练习册，墙上贴着小时候的画。窗外已经是夜里。'),""",
            """  say('1.1-study.jpg', '白光散去。你回到童年时的房间。桌上堆着课本和练习册，窗外已经是夜里。', {
    fadeIn: 'white',
    fadeMs: 1100,
    letterbox: true,
    loop: 'tick',
  }),""",
        ),
        (
            """  say('1.1-study.jpg', '你走到窗边。隔壁房子的窗户还亮着灯。'),
  say('1.1-study.jpg', '隔着两扇窗，你看见小偶坐在书桌前写作业。'),""",
            """  say('1.1-study.jpg', '你走到窗边。隔壁的窗还亮着，小偶坐在书桌前写作业。'),""",
        ),
        (
            """  say('1.1-study.jpg', '桌前的孩子低着头，写了一会儿，忍不住抬头看向隔壁。'),
  say('1.1-study.jpg', '隔壁的小偶像是写完了，正在收拾书包。孩子看了一眼自己的练习册，又低下去。'),""",
            """  say('1.1-study.jpg', '桌前的孩子写了一会儿，忍不住抬头。隔壁的小偶已经写完，正在收拾书包。他看了一眼自己的练习册，又低下去。'),""",
        ),
        (
            """  say('1.1-study.jpg', '他抬头，看向隔壁的窗户。'),
  say('1.1-study.jpg', '小偶好像听见了什么，朝这边看了一眼。'),
  say('1.1-study.jpg', '孩子立刻低下头，假装继续写作业。'),""",
            """  say('1.1-study.jpg', '他抬头。小偶好像听见了什么，朝这边看了一眼。孩子立刻低下头，假装继续写作业。'),""",
        ),
        (
            """  say('1.2-sketchbook.jpg', '你走近两步，站在他们身后，从肩膀后面看过去。'),
  say('1.2-sketchbook.jpg', '画册上是一栋房子。有大落地窗，还有一个小院子。'),""",
            """  say('1.2-sketchbook.jpg', '你走近两步，从他们肩膀后面看过去。画册上是一栋房子，有大落地窗，还有一个小院子。'),""",
        ),
        (
            """  say('1.3-luggage.jpg', '你站在家门口的台阶边。小吉在帮他把行李箱和纸箱搬上车。'),
  say('1.3-luggage.jpg', '后备箱已经塞得满满当当。小偶手里还抱着最后一个纸箱。'),""",
            """  say('1.3-luggage.jpg', '你站在家门口的台阶边。小吉帮他把行李搬上车，后备箱塞得满满，小偶手里还抱着最后一个纸箱。'),""",
        ),
        (
            """  say('1.3-luggage.jpg', '他把那本画满房子的画册放进箱子里。'),
  say('1.3-luggage.jpg', '家里人在催他上车。'),""",
            """  say('1.3-luggage.jpg', '他把那本画满房子的画册放进箱子。家里人在催他上车。'),""",
        ),
    ],
}


def main() -> None:
    for name, pairs in PAIRS.items():
        path = STORY / name
        text = path.read_text(encoding="utf-8")
        for old, new in pairs:
            if old not in text:
                print(f"!! {name}: 没找到待替换段落：{old.strip().splitlines()[0][:40]}")
                continue
            text = text.replace(old, new, 1)
        path.write_text(text, encoding="utf-8")
        print(f"{name}: 已压缩 {len(pairs)} 处")


if __name__ == "__main__":
    main()
