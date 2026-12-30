// "Làm tiếp": the most recently opened set that has an unfinished attempt. Reads storage directly so the shared progress store isn't swapped.
import { get } from 'idb-keyval'
import type { SetEntry } from '../../state/library.svelte'
import type { Progress } from '../../state/progress.svelte'

export interface Resume { entry: SetEntry; pos: number; total: number; label: string }

export const modeLabel = (a: { mode: string; study?: boolean }): string => (a.study ? 'Ôn thẻ' : a.mode === 'test' ? 'Làm bài' : 'Luyện tập')

export async function findResume(entries: SetEntry[]): Promise<Resume | null> {
  let best: Resume | null = null
  let bestAt = -1
  for (const entry of entries) {
    let p: Progress | undefined
    try {
      p = await get<Progress>(`prog:${entry.id}`)
    } catch {
      continue
    }
    const c = p?.current
    if (!c || c.finishedAt || !c.order.length) continue
    const at = Math.max(entry.openedAt ?? 0, c.startedAt)
    if (at > bestAt) {
      bestAt = at
      best = { entry, pos: Math.min(c.pos, c.order.length), total: c.order.length, label: modeLabel(c) }
    }
  }
  return best
}
