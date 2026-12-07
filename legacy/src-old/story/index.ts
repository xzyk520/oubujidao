import type { StoryNode } from '../types'
import { prologue } from './prologue'
import { chapterJoy } from './ch1-joy'
import { chapterSorrow } from './ch2-sorrow'
import { chapterFear } from './ch3-fear'
import { chapterAnger } from './ch4-anger'
import { endingNodes } from './ending'

/** 全部剧情节点，按章节顺序展开 */
export const ALL_NODES: StoryNode[] = [
  ...prologue,
  ...chapterJoy,
  ...chapterSorrow,
  ...chapterFear,
  ...chapterAnger,
  ...endingNodes,
]

export const NODE_MAP = new Map(ALL_NODES.map((n) => [n.id, n]))

export const FIRST_NODE = prologue[0].id

export function getNode(id: string): StoryNode {
  const node = NODE_MAP.get(id)
  if (!node) throw new Error(`未找到剧情节点: ${id}`)
  return node
}

/** 开发期校验：所有跳转目标必须存在 */
export function validateStory(): string[] {
  const errors: string[] = []
  for (const node of ALL_NODES) {
    if (node.next && !NODE_MAP.has(node.next)) {
      errors.push(`${node.id}.next -> ${node.next} 不存在`)
    }
    for (const c of node.choices ?? []) {
      if (!NODE_MAP.has(c.next)) errors.push(`${node.id}.choice -> ${c.next} 不存在`)
    }
    if (node.minigame && !NODE_MAP.has(node.minigame.onWin)) {
      errors.push(`${node.id}.minigame.onWin -> ${node.minigame.onWin} 不存在`)
    }
  }
  return errors
}
