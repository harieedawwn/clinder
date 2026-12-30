// What the controls show, read from the engine: the HUD snapshot, the end-of-run numbers and the little notices.
import { BOMBS, type BombId } from '../../core/dig/bombs'
import { MAX_CHARGES } from '../../core/dig/config'
import { CONTRACTS } from '../../core/dig/contracts'
import { capOf } from '../../core/dig/energy'
import { masteredCount } from '../../core/dig/learn'
import { canBurst } from '../../core/dig/quiz'
import { newRun } from '../../core/dig/run'
import { RELICS } from '../../core/dig/relics'
import type { DigEvent, RunState } from '../../core/dig/types'
import { FOSSIL_NAMES } from './gl/relicModels'
import type { Note } from './Notice.svelte'
import type { Pictures } from './pictures'

export function snapshot(run: RunState) {
  return {
    charges: run.charges, part: run.charges >= MAX_CHARGES ? 0 : Math.min(1, run.energy / capOf(run)),
    inv: [...run.inv], slots: run.slots, armed: run.armed.length, offer: run.offer, canAsk: canBurst(run), over: run.status === 'over', rerolls: run.rerolls,
    rescues: run.rescues, contracts: [...run.contracts], biome: run.biome, style: run.style, depth: run.depth, relics: [...run.relics],
    contract: run.contract ? { ...run.contract } : null,
  }
}

export type Snap = ReturnType<typeof snapshot>

/** Before the first run is read. */
export const emptySnap = (): Snap => snapshot({ ...newRun(Array.from({ length: 8 }, (_, k) => `q${k}`), 0)!, inv: [] as BombId[], charges: 0, energy: 0 })

export const endStats = (run: RunState) => [
  { label: 'Câu đã thuộc', value: masteredCount(run.learn) },
  { label: 'Bom đã dùng', value: run.stats.bombs },
  { label: 'Ô đất đã phá', value: run.stats.broken },
  { label: 'Chuỗi dài nhất', value: run.stats.bestStreak },
  { label: 'Rương đã mở', value: run.stats.chests },
  { label: 'Cổ vật', value: run.relics.length },
]

/** The local date, for Mỏ hôm nay. */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function noteOf(e: DigEvent, art: Pictures): Note | null {
  if (e.e === 'relic') return { title: `Cổ vật: ${RELICS[e.id].name}`, text: RELICS[e.id].about, picture: art.relic(e.id) }
  if (e.e === 'contract' && e.done) return { title: 'Xong việc phụ', text: CONTRACTS[e.id].name }
  if (e.e !== 'found') return null
  if (e.fossil !== undefined) return { title: `Hóa thạch: ${FOSSIL_NAMES[e.fossil]}`, picture: art.fossil(e.fossil) }
  if (e.what === 'spring') return { title: 'Mạch nước ngầm', text: 'Đất đá quanh đó mềm đi.' }
  if (e.what === 'hollow') return { title: 'Đá rỗng', text: e.bomb ? `Bên trong là bom ${BOMBS[e.bomb].name}.` : undefined }
  if (e.what === 'chest' && e.bomb) return { title: 'Mở được rương', text: `Bên trong là bom ${BOMBS[e.bomb].name}.`, picture: art.bomb(e.bomb, 0) }
  return null
}
