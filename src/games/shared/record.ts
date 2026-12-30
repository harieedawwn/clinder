// Every game answer lands in the set's progress, like the normal player: last score per item.
import { progress, saveSoon } from '../../state/progress.svelte'

export function recordAnswer(itemId: string, score: number): void {
  progress.data.results = { ...progress.data.results, [itemId]: score }
  saveSoon()
}
