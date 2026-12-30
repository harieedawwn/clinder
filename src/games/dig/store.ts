// Local persistence (IndexedDB): the run of each set is saved after every move; records and the question order are global.
import { del, get, set } from 'idb-keyval'
import type { Order } from '../../core/dig/learn'
import { emptyRecords, parseRecords, type Records } from '../../core/dig/records'
import { deserialize, serialize } from '../../core/dig/save'
import type { RunState } from '../../core/dig/types'

const runKey = (setId: string) => `clinder.dig.run:${setId}`
const RECORDS = 'clinder.dig.records'
const ORDER = 'clinder.dig.order'

// a blocked or full storage only means the run is not resumable
const ignore = () => {}

export async function loadRun(setId: string, ids: string[]): Promise<RunState | null> {
  const text = await get<string>(runKey(setId)).catch(ignore)
  const run = text ? deserialize(text, ids) : null
  return run?.status === 'playing' ? run : null
}

export function saveRun(setId: string, run: RunState): void {
  if (run.status === 'over') clearRun(setId)
  else void set(runKey(setId), serialize(run)).catch(ignore)
}

export function clearRun(setId: string): void {
  void del(runKey(setId)).catch(ignore)
}

export async function loadRecords(): Promise<Records> {
  const text = await get<string>(RECORDS).catch(ignore)
  return text ? parseRecords(text) : emptyRecords()
}

export function saveRecords(records: Records): void {
  void set(RECORDS, JSON.stringify(records)).catch(ignore)
}

export async function loadOrder(): Promise<Order> {
  const v = await get<Order>(ORDER).catch(ignore)
  return v === 'seq' || v === 'random' ? v : 'smart'
}

export function saveOrder(order: Order): void {
  void set(ORDER, order).catch(ignore)
}
