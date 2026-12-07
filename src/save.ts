import type { SaveData } from './types'

const KEY = 'oubujidao.save.v1'

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as SaveData
    if (data.version !== 1) return null
    if (typeof data.step !== 'number') return null
    return data
  } catch {
    return null
  }
}

export function saveProgress(data: Omit<SaveData, 'version' | 'updatedAt'>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...data, version: 1, updatedAt: Date.now() }))
  } catch {
    /* 无痕模式下写不进去，忽略 */
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
