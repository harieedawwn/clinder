// Every game answer lands in the set's progress, like the normal player: last score per item + spaced-review boxes.
import { progress, recordSrs, saveSoon } from '../../state/progress.svelte'

export function recordAnswer(itemId: string, score: number, known: ReadonlySet<string>): void {
  progress.data.results = { ...progress.data.results, [itemId]: score }
  recordSrs({ [itemId]: score }, known)
  saveSoon()
}

/** Update a Thử thách record (higher is better); returns true when beaten. */
export function saveBest(game: 'ladder' | 'stages' | 'cards', value: number): boolean {
  const prev = progress.data.best?.[game]
  const record = value > 0 && (prev === undefined || value > prev)
  if (record) progress.data.best = { ...progress.data.best, [game]: value }
  saveSoon()
  return record
}
