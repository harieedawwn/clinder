// The questions a run draws from: a set of the library, or the first sample for the #/lab/dig playground.
import { poolIds } from '../../core/dig/learn'
import { parse } from '../../core/parse'
import type { Item } from '../../core/types'
import { hasMath, loadRender } from '../../render/rich.svelte'
import { getSet } from '../../state/library.svelte'

async function fromSource(source: string): Promise<Map<string, Item>> {
  await loadRender(hasMath(source))
  const set = parse(source).set
  const ids = new Set(poolIds(set))
  return new Map(set.items.filter((it) => ids.has(it.id)).map((it) => [it.id, it]))
}

/** Null when the set is not in the library. */
export async function loadItems(setId: string): Promise<Map<string, Item> | null> {
  if (setId) {
    const rec = await getSet(setId)
    return rec ? fromSource(rec.source) : null
  }
  const base = import.meta.env.BASE_URL
  const index = (await fetch(`${base}samples/index.json`).then((r) => r.json())) as { file: string }[]
  return fromSource(await fetch(`${base}samples/${index[0].file}`).then((r) => r.text()))
}
