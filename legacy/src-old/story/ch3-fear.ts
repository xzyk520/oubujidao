import type { StoryNode } from '../types'

export const chapterFear: StoryNode[] = [
  {
    id: 'f1',
    emotion: 'fear',
    lines: [
      { text: '第三间屋子没有门。阿澈是摸进去的。' },
      { text: '黑暗里有很多张脸，都长得很像林知，但没有一张在看他。' },
      { who: '守梦人', text: '他怕的不是黑。是有人在黑里叫他的名字，而他不确定自己该不该答应。' },
      { who: '林知', text: '……有人吗？' },
      { who: '阿澈', text: '有。我在。' },
      { who: '林知', text: '你怎么证明你不是我想出来的。' },
      { who: '阿澈', text: '我证明不了。但如果真是你想出来的，我会记得给你带夜灯。' },
      { who: '守梦人', text: '在黑暗里认出他来。别认错。' },
    ],
    minigame: { id: 'memory', onWin: 'f_win' },
  },
  {
    id: 'f_win',
    emotion: 'fear',
    lines: [
      { text: '灯一盏一盏亮起来。房间其实是空的。' },
      { text: '墙角放着一个夜灯底座，灯泡早就烧了，插头还连着——像是随时准备再亮一次。' },
      { who: '林知', text: '这个不能扔。我小时候一直用它。' },
      { who: '阿澈', text: '现在还怕黑吗。' },
      { who: '林知', text: '怕。但以前有它，后来有你。' },
    ],
    unlock: 'nightlight',
    next: 'a1',
  },
]
