import type { ComponentType } from 'react'
import type { MinigameId } from '../types'
import { Match3 } from './Match3'
import { Sokoban } from './Sokoban'
import { Memory } from './Memory'

/**
 * 小游戏的统一契约。
 * 每个小游戏都是黑盒：只上报「赢了」或「输了」，主流程不关心它内部怎么实现。
 * 新增小游戏 = 加一个组件 + 在 MINIGAMES 里登记一行。
 */
export interface MinigameProps {
  onWin: () => void
  onLose: () => void
}

export interface MinigameDef {
  id: MinigameId
  title: string
  hint: string
  Component: ComponentType<MinigameProps>
}

export const MINIGAMES: Record<MinigameId, MinigameDef> = {
  match3: {
    id: 'match3',
    title: '捡起滚动的弹珠',
    hint: '交换两颗相邻的弹珠，让三颗同色连成一线。',
    Component: Match3,
  },
  sokoban: {
    id: 'sokoban',
    title: '把纸箱搬出去',
    hint: '方向键或 WASD 移动，把每个箱子推到标记点上。',
    Component: Sokoban,
  },
  memory: {
    id: 'memory',
    title: '在黑暗里认出他',
    hint: '翻开两张卡片，把相同的图案配成一对。',
    Component: Memory,
  },
}
