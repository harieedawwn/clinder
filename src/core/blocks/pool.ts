// Which questions Xếp khối may ask (docs/spec/games.md §3): one-shot kinds only, never note-bound ones.
import type { McqItem, QuizSet, ShortItem, TfItem, ClozeItem } from '../types'

export type BlockItem = McqItem | TfItem | ShortItem | ClozeItem
const KINDS = new Set(['mcq', 'tf', 'short', 'cloze'])


export const blockItems = (set: QuizSet): BlockItem[] => set.items.filter((it): it is BlockItem => KINDS.has(it.kind) && !it.noteId)
