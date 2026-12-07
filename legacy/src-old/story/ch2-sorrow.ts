import type { StoryNode } from '../types'

export const chapterSorrow: StoryNode[] = [
  {
    id: 's1',
    emotion: 'sorrow',
    lines: [
      { text: '第二间屋子在下雨。雨是从屋里往外下的。' },
      { text: '一间空荡荡的电影院。银幕上放着没有声音的画面，座位上只坐着一个背影。' },
      { who: '林知', text: '你来得正好。这场快结束了。' },
      { who: '阿澈', text: '演的什么？' },
      { who: '林知', text: '我忘了。我只记得那天我在等一个人，等到灯亮了也没等到。' },
      { text: '过道上堆满了纸箱，每一个都装着同一部电影的票根。' },
      { text: '他大概是想把它们搬出去，却一直搬到一半。' },
      { who: '守梦人', text: '忧伤是比较重的东西。他一个人搬不动。' },
    ],
    minigame: { id: 'sokoban', onWin: 's_win' },
  },
  {
    id: 's_win',
    emotion: 'sorrow',
    lines: [
      { who: '林知', text: '你比我有耐心。' },
      { text: '他从最上面那个箱子里抽出一张票根递过来。日期是七年前，他们第一次一起看电影的那天。' },
      { who: '阿澈', text: '那天我来晚了。' },
      { who: '林知', text: '我知道。所以我一直留着两张。' },
      { text: '票根的字迹已经淡得看不清片名，背面用铅笔写着两个座位号——都是同一个人的笔迹。' },
    ],
    unlock: 'ticket',
    next: 'f1',
  },
]
