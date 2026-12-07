import type { StoryNode } from '../types'

export const endingNodes: StoryNode[] = [
  {
    id: 'z1',
    emotion: 'dawn',
    lines: [
      { who: '守梦人', text: '四件东西都在你手上了。' },
      { who: '阿澈', text: '最后一把钥匙呢。' },
      { who: '守梦人', text: '不在我这里。在他那里。' },
      { who: '阿澈', text: '什么意思。' },
      { who: '守梦人', text: '意思是他得自己愿意醒。' },
      { text: '阿澈把四件东西摊开在病床边的地上：一枚瓶盖，一张票根，一个夜灯底座，半截铅笔。' },
      { text: '然后他做了一件很傻的事——把它们摆成一个只有他们两个看得懂的图形。' },
      { who: '林知', text: '……你摆错了。' },
      { who: '林知', text: '弹珠应该在中间。' },
      { text: '三月的最后一天，林知睁开了眼睛。' },
    ],
    end: true,
  },
]
