// Local persistence for the lab: the run (autosaved after every move) and records.
import { deserialize, serialize, type RunState } from '../../core/blocks/run'

const RUN = 'clinder.blocks.run'
const REC = 'clinder.blocks.records'

export interface Records { best: number; chain: number; daily: { day: string; score: number } | null }

export function loadRun(): RunState | null {
  try {
    const t = localStorage.getItem(RUN)
    return t ? deserialize(t) : null
  } catch {
    return null
  }
}

export function saveRun(run: RunState): void {
  try {
    localStorage.setItem(RUN, serialize(run))
  } catch {
    // storage full or blocked: the run just isn't resumable
  }
}

export function loadRecords(): Records {
  try {
    const r = JSON.parse(localStorage.getItem(REC) ?? 'null') as Records | null
    if (r && typeof r.best === 'number') return r
  } catch {
    // ignore
  }
  return { best: 0, chain: 0, daily: null }
}

export function saveRecords(r: Records): void {
  try {
    localStorage.setItem(REC, JSON.stringify(r))
  } catch {
    // ignore
  }
}
