import type { StoryNode } from '../types'

export const chapterJoy: StoryNode[] = [
  {
    id: 'j1',
    emotion: 'joy',
    lines: [
      { text: '第一间屋子亮得刺眼。' },
      { text: '是夏天，是屋顶，是十七岁那年他们一起偷跑上去的下午。' },
      { who: '林知', text: '你看，整座城都在我们脚底下。' },
      { who: '阿澈', text: '你站太边上了。' },
      { who: '林知', text: '摔下去也不疼的。这是梦啊。' },
      { text: '屋顶上铺满了玻璃弹珠，一颗一颗滚向边缘。林知笑着去接，却怎么也接不住。' },
      { who: '林知', text: '奇怪……它们怎么不听话了。' },
      { who: '守梦人', text: '快乐在这个人的记忆里，是一地滚动的碎片。你得替他把它们捡回来。' },
    ],
    minigame: { id: 'match3', onWin: 'j_win' },
  },
  {
    id: 'j_win',
    emotion: 'joy',
    lines: [
      { text: '最后一颗弹珠停下的时候，屋顶忽然安静了。' },
      { text: '林知蹲下来，从瓦缝里抠出一枚汽水瓶盖，锈了一圈，边缘还有被咬过的牙印。' },
      { who: '林知', text: '这个我一直留着。那天你买汽水，只剩最后一瓶，你让给我了。' },
      { who: '阿澈', text: '我不爱喝甜的。' },
      { who: '林知', text: '骗人。你那天看了很久。' },
      { text: '瓶盖落进掌心，还是凉的，带着汽水的甜味。' },
    ],
    unlock: 'bottle_cap',
    next: 's1',
  },
]
