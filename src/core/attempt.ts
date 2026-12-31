// Attempt helpers: question order, option order, answered checks, bank words, section breakdown. Pure, seeded.
import type { Answer, Mastery } from './grade'
import { seedFrom, shuffle, shuffledIndices } from './shuffle'
import { isScored, type ClozeItem, type GroupItem, type Item, type Kind, type MatchItem, type OrderItem, type QuizSet } from './types'

/** Suffix of a card's second showing in the same session (marked chưa nhớ). */
const REPEAT = '~2'
export const baseId = (id: string): string => (id.endsWith(REPEAT) ? id.slice(0, -REPEAT.length) : id)

/** A forgotten card comes back once, at the end; marking it remembered takes the repeat away again. */
export function withRepeat(order: readonly string[], id: string, forgot: boolean): string[] {
  const again = baseId(id) + REPEAT
  if (id === again) return [...order]
  if (!forgot) return order.filter((x) => x !== again)
  return order.includes(again) ? [...order] : [...order, again]
}

/** Items of an attempt order; a repeated card is a copy under its own id, so it starts unanswered. */
export function orderItems(set: QuizSet, order: readonly string[]): Item[] {
  const byId = new Map(set.items.map((it) => [it.id, it]))
  return order.flatMap((id) => {
    const it = byId.get(baseId(id))
    return it ? [it.id === id ? it : { ...it, id }] : []
  })
}

/** Item ids to play, in order. Shuffles within sections; items sharing a note stay together, the note's order kept. */
export function buildOrder(set: QuizSet, opts: { shuffle: boolean; seed: number; kinds: ReadonlySet<Kind>; only?: readonly string[] }): string[] {
  const only = opts.only ? new Set(opts.only) : null
  const pick = (it: Item) => it.kind !== 'note' && opts.kinds.has(it.kind) && (!only || only.has(it.id))
  const runs: Item[][][] = []
  let lastSection: string | undefined = '\u0000'
  for (const it of set.items) {
    if (!pick(it)) continue
    if (it.sectionId !== lastSection) {
      runs.push([])
      lastSection = it.sectionId
    }
    const blocks = runs[runs.length - 1]
    const prev = blocks[blocks.length - 1]
    if (prev && it.noteId && prev[0].noteId === it.noteId) prev.push(it)
    else blocks.push([it])
  }
  return runs.flatMap((blocks, i) => (opts.shuffle ? shuffle(blocks, opts.seed + i) : blocks)).flat().map((it) => it.id)
}

const MASTERY_RANK = { again: 0, partial: 1, known: 2 } as const

/** Study session (essay + flash): not-yet-rated and Chưa thuộc first, Đã thuộc last; set order kept within a rank. */
export function studyOrder(set: QuizSet, mastery: Readonly<Record<string, Mastery>>): string[] {
  const ids = buildOrder(set, { shuffle: false, seed: 0, kinds: STUDY_KINDS })
  const rank = (id: string) => (mastery[id] ? MASTERY_RANK[mastery[id]] : -1)
  return ids.map((id, i) => ({ id, i, r: rank(id) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.id)
}

export const STUDY_KINDS: ReadonlySet<Kind> = new Set(['essay', 'flash'])

/** Display order of an item's options/statements as original indices. */
export function optionOrder(item: Item, seed: number, mix = true): number[] {
  const n = item.kind === 'mcq' ? item.options.length : item.kind === 'tf' ? item.statements.length : 0
  const mixed = mix && (item.kind === 'mcq' || item.kind === 'tf') && item.shuffle
  return mixed ? shuffledIndices(n, seedFrom(`${seed}:${item.id}`)) : Array.from({ length: n }, (_, i) => i)
}

/** Word bank of a cloze item: first accepted answer of each blank plus distractors, seeded mix. */
export function bankWords(item: ClozeItem, seed: number): string[] {
  const words = item.segments.flatMap((s) => (s.t === 'blank' ? [s.answers[0] ?? ''] : []))
  return shuffle([...words, ...item.distractors], seedFrom(`${seed}:bank:${item.id}`))
}

/** Right-hand column of a match item: rights plus distractors, mixed unless shuffle=no. */
export function matchRights(item: MatchItem, seed: number): string[] {
  const all = [...item.pairs.map((p) => p.right), ...item.distractors]
  return item.shuffle ? shuffle(all, seedFrom(`${seed}:rights:${item.id}`)) : all
}

/** Starting sequence of an order item (original indices), never already solved when it can be avoided. */
export function orderStart(item: OrderItem, seed: number): number[] {
  const n = item.items.length
  const seq = shuffledIndices(n, seedFrom(`${seed}:order:${item.id}`))
  return n > 1 && seq.every((v, i) => v === i) ? [...seq.slice(1), seq[0]] : seq
}

/** Tray of a group item: every [group, index] pair, seeded mix. */
export function groupTray(item: GroupItem, seed: number): [number, number][] {
  const all = item.groups.flatMap((g, gi) => g.items.map((_, ii): [number, number] => [gi, ii]))
  return shuffle(all, seedFrom(`${seed}:tray:${item.id}`))
}

/**
 * Whether a stored answer still has the shape of its item. A set edited after the attempt keeps the item id
 * (it comes from the kind, prompt and first entry) while options, pairs or groups may have changed.
 */
export function fitsItem(item: Item, answer: Answer): boolean {
  const within = (xs: readonly number[], n: number) => xs.every((x) => x >= 0 && x < n)
  switch (answer.kind) {
    case 'mcq':
      return item.kind === 'mcq' && within(answer.picks, item.options.length)
    case 'tf':
      return item.kind === 'tf' && answer.marks.length === item.statements.length
    case 'short':
      return item.kind === 'short'
    case 'cloze':
      return item.kind === 'cloze' && answer.blanks.length === item.segments.filter((s) => s.t === 'blank').length
    case 'match':
      return item.kind === 'match' && answer.rights.length === item.pairs.length
    case 'order':
      return item.kind === 'order' && answer.sequence.length === item.items.length && within(answer.sequence, item.items.length)
    case 'group':
      return (
        item.kind === 'group' &&
        answer.placements.length === item.groups.length &&
        answer.placements.every((row, g) => row.length === item.groups[g].items.length && row.every((x) => x === null || x < item.groups.length))
      )
    case 'spot':
      return item.kind === 'spot' && within(answer.picks, item.segments.length)
    case 'flash':
    case 'essay':
      return item.kind === answer.kind
  }
}

/** True when the learner gave any input. */
export function isAnswered(answer: Answer | undefined): boolean {
  if (!answer) return false
  switch (answer.kind) {
    case 'mcq':
      return answer.picks.length > 0
    case 'tf':
      return answer.marks.some((m) => m !== null)
    case 'short':
      return answer.text.trim() !== ''
    case 'cloze':
      return answer.blanks.some((b) => b.trim() !== '')
    case 'match':
      return answer.rights.some((r) => r !== null)
    case 'order':
      return answer.sequence.length > 0
    case 'group':
      return answer.placements.some((g) => g.some((p) => p !== null))
    case 'spot':
      return answer.picks.length > 0
    case 'flash':
    case 'essay':
      return true
  }
}

export interface SectionScore {
  title: string
  got: number
  max: number
}

/** Points per section over the played items (items without a section are grouped under ''). */
export function sectionScores(set: QuizSet, ids: readonly string[], scores: Record<string, number>): SectionScore[] {
  const titles = new Map(set.sections.map((s) => [s.id, s.title]))
  const played = new Set(ids)
  const out = new Map<string, SectionScore>()
  for (const it of set.sections.length ? set.items : []) {
    if (!played.has(it.id) || !isScored(it)) continue
    const key = it.sectionId ?? ''
    const row = out.get(key) ?? { title: titles.get(key) ?? '', got: 0, max: 0 }
    row.max += it.points
    row.got += (scores[it.id] ?? 0) * it.points
    out.set(key, row)
  }
  return [...out.values()]
}

export interface Selection {
  /** Kinds to keep; empty = all. */
  kinds: readonly Kind[]
  /** Section ids to keep; empty = all. */
  sections: readonly string[]
  /** Max items picked at random from the filtered pool; 0 = all. */
  count: number
  seed: number
}

const askable = (it: Item, kinds: ReadonlySet<Kind>) => it.kind !== 'note' && kinds.has(it.kind)

/** Item ids of the filtered pool, in set order. `count` picks a seeded random subset of it. */
export function selectItems(set: QuizSet, sel: Selection, playable: ReadonlySet<Kind>): string[] {
  const kinds = new Set(sel.kinds)
  const sections = new Set(sel.sections)
  const pool = set.items.filter(
    (it) => askable(it, playable) && (!kinds.size || kinds.has(it.kind)) && (!sections.size || sections.has(it.sectionId ?? '')),
  )
  const ids = pool.length > sel.count && sel.count > 0 ? new Set(shuffle(pool, sel.seed).slice(0, sel.count).map((it) => it.id)) : null
  return pool.filter((it) => !ids || ids.has(it.id)).map((it) => it.id)
}

/** Askable items per kind, in order of first appearance. */
export function kindCounts(set: QuizSet, playable: ReadonlySet<Kind>): { kind: Kind; n: number }[] {
  const m = new Map<Kind, number>()
  for (const it of set.items) if (askable(it, playable)) m.set(it.kind, (m.get(it.kind) ?? 0) + 1)
  return [...m].map(([kind, n]) => ({ kind, n }))
}

/** Askable items per section (items before the first section are skipped). */
export function sectionCounts(set: QuizSet, playable: ReadonlySet<Kind>): { id: string; title: string; n: number }[] {
  return set.sections
    .map((s) => ({ id: s.id, title: s.title, n: set.items.filter((it) => askable(it, playable) && it.sectionId === s.id).length }))
    .filter((s) => s.n > 0)
}
