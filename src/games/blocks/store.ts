// Local persistence (IndexedDB, per set): the run is saved after every placement, records survive "Chơi lại".
import { del, get, set } from 'idb-keyval'
import { deserialize, serialize, type RunState } from '../../core/blocks/run'

const runKey = (setId: string) => `clinder.blocks.run:${setId}`
const recKey = (setId: string) => `clinder.blocks.rec:${setId}`

export interface Records {
  best: number
  chain: number
  /** Best "Lượt ngày" score per local date (YYYY-MM-DD). */
  daily: Record<string, number>
}

export const emptyRecords = (): Records => ({ best: 0, chain: 0, daily: {} })

export async function loadRun(setId: string): Promise<RunState | null> {
  try {
    const t = await get<string>(runKey(setId))
    return t ? deserialize(t) : null
  } catch {
    return null
  }
}

export async function saveRun(setId: string, run: RunState): Promise<void> {
  try {
    await set(runKey(setId), serialize(run))
  } catch {
    // storage full or blocked: the run just isn't resumable
  }
}

/** "Bỏ lượt", or a finished run: nothing to resume. */
export async function clearRun(setId: string): Promise<void> {
  try {
    await del(runKey(setId))
  } catch {
    // ignore
  }
}

export async function loadRecords(setId: string): Promise<Records> {
  try {
    const r = await get<Records>(recKey(setId))
    if (r && typeof r.best === 'number') return { best: r.best, chain: r.chain ?? 0, daily: r.daily ?? {} }
  } catch {
    // ignore
  }
  return emptyRecords()
}

export async function saveRecords(setId: string, r: Records): Promise<void> {
  try {
    await set(recKey(setId), { best: r.best, chain: r.chain, daily: { ...r.daily } })
  } catch {
    // ignore
  }
}

/** Fold a run into the records; returns what was beaten. */
export function bump(r: Records, run: RunState): { best: boolean; chain: boolean; daily: boolean } {
  const out = { best: run.score > r.best, chain: run.chain.best > r.chain, daily: false }
  r.best = Math.max(r.best, run.score)
  r.chain = Math.max(r.chain, run.chain.best)
  if (run.day && run.score > (r.daily[run.day] ?? 0)) {
    r.daily[run.day] = run.score
    out.daily = true
  }
  return out
}
