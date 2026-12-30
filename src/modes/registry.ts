// Mode registry (docs/spec/modes.md §1): the set screen lists these. New mode = one entry here (+ its route/view).
import type { IconName } from '../ui/Icon.svelte'

/** Fewest askable items for Xếp khối (docs/spec/games.md §3). */
export const MIN_BLOCKS = 6

export interface ModeInfo {
  /** Askable (scored) items in the set. */
  scored: number
  /** Essay + flash items. */
  study: number
  /** Mind-map cards (`Label: detail` nodes). */
  mind?: number
  /** Items Xếp khối can ask (mcq, tf, short, cloze; blockItems()). */
  blocks?: number
}

export interface StudyMode {
  id: 'practice' | 'test' | 'cards' | 'blocks' | 'read'
  label: string
  /** ≤ 5 words, shown under the label. */
  hint: string | ((i: ModeInfo) => string)
  icon: IconName
  available: (i: ModeInfo) => boolean
  /** How Bắt đầu runs it: a player attempt (practice/test/cards) or a plain route (read). */
  run: { kind: 'play'; mode: 'practice' | 'test'; study?: boolean } | { kind: 'route'; href: (id: string) => string }
  /** Shows the "Tùy chọn" block (question filters) when selected. */
  options: boolean
}

export const MODES: readonly StudyMode[] = [
  { id: 'practice', label: 'Luyện tập', hint: 'Biết đúng sai ngay', icon: 'check', available: (i) => i.scored > 0, run: { kind: 'play', mode: 'practice' }, options: true },
  { id: 'test', label: 'Làm bài', hint: 'Tính giờ, nộp mới chấm', icon: 'clock', available: (i) => i.scored > 0, run: { kind: 'play', mode: 'test' }, options: true },
  { id: 'cards', label: 'Ôn thẻ', hint: 'Thẻ, tự luận, sơ đồ', icon: 'copy', available: (i) => i.study > 0 || (i.mind ?? 0) > 0, run: { kind: 'play', mode: 'practice', study: true }, options: false },
  { id: 'blocks', label: 'Xếp khối', hint: 'Xếp ô, trả lời để nâng cấp', icon: 'grid', available: (i) => (i.blocks ?? 0) >= MIN_BLOCKS, run: { kind: 'route', href: (id) => `/blocks/${id}` }, options: false },
  { id: 'read', label: 'Lướt đề', hint: 'Che đáp án, chạm để lật', icon: 'guide', available: () => true, run: { kind: 'route', href: (id) => `/read/${id}` }, options: false },
]

export const availableModes = (i: ModeInfo): StudyMode[] => MODES.filter((m) => m.available(i))

export const modeHint = (m: StudyMode, i: ModeInfo): string => (typeof m.hint === 'function' ? m.hint(i) : m.hint)
