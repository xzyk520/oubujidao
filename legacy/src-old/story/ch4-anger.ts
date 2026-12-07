import type { StoryNode } from '../types'

export const chapterAnger: StoryNode[] = [
  {
    id: 'a1',
    emotion: 'anger',
    lines: [
      { text: '第四间屋子最安静，安静得像有人在里面憋着气。' },
      { who: '林知', text: '你终于来了。' },
      { who: '阿澈', text: '你在生气。' },
      { who: '林知', text: '我在生我自己的气。' },
      { who: '林知', text: '那天我本来要去接你。我迟到了十分钟，然后我就躺在了这里。' },
      { who: '阿澈', text: '那场事故不是你的错。' },
      { who: '林知', text: '那你告诉我，为什么躺在这里的是我，不是你？' },
    ],
    choices: [
      { text: '「是我的错。那天是我非要你来。」', next: 'a2a', set: { guilt: 1 } },
      { text: '「没有为什么。事情就是发生了。」', next: 'a2b', set: { calm: 1 } },
      { text: '「你要是真生气，就站起来骂我。」', next: 'a2c', set: { spark: 1 } },
    ],
  },
  {
    id: 'a2a',
    emotion: 'anger',
    lines: [
      { who: '林知', text: '……你别抢。' },
      { who: '林知', text: '这七年，我一直在替你把话说成“没关系”。现在轮到我了，你也别抢。' },
      { who: '阿澈', text: '好。你说。' },
      { text: '他张了张嘴，很久没出声。最后只是把桌上的半截铅笔推了过来。' },
    ],
    next: 'a3',
  },
  {
    id: 'a2b',
    emotion: 'anger',
    lines: [
      { who: '林知', text: '你总是这样。' },
      { who: '林知', text: '什么都接受，什么都能过去。你有没有想过，我过不去。' },
      { who: '阿澈', text: '……我知道。' },
      { who: '林知', text: '你知道就好。' },
      { text: '他把桌上的半截铅笔推了过来。笔尖断了，纸上的“对”字后面什么都没有。' },
    ],
    next: 'a3',
  },
  {
    id: 'a2c',
    emotion: 'anger',
    lines: [
      { who: '林知', text: '你——' },
      { text: '他愣住了，然后笑了。这是整间屋子里他第一次笑。' },
      { who: '林知', text: '这七年你都是这么跟我说话的吗。' },
      { who: '阿澈', text: '是啊。你一直没回我。' },
      { text: '桌上那半截铅笔被推了过来。纸上的“对”字后面，什么都没有。' },
    ],
    next: 'a3',
  },
  {
    id: 'a3',
    emotion: 'anger',
    lines: [
      { who: '林知', text: '我写了一整晚，想跟你道歉。' },
      { who: '阿澈', text: '你不用道歉。' },
      { who: '林知', text: '那我要说什么。' },
      { who: '阿澈', text: '说你醒了以后想吃什么。' },
    ],
    unlock: 'pencil',
    next: 'z1',
  },
]
