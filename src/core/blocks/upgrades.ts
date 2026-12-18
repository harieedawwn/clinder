// Upgrade registry (docs/spec/games.md §3.4). One entry per upgrade; balancing = editing this data.
import type { PieceDef } from './pieces'
import { makeRng, next, seedFrom } from './rng'
import type { RunState } from './run'

/** 0 Thường, 1 Khá, 2 Hiếm. */
export type Rarity = 0 | 1 | 2
export const RARITY_NAME = ['Thường', 'Khá', 'Hiếm'] as const
export const MAX_ACTIVE = 5

/** Everything upgrades can change. Entries set only what they touch; effects() folds them. */
export interface Fx {
  /** Deal weight multiplier for a piece. */
  weightMul: (p: PieceDef) => number
  /** Extra points per placed cell. */
  cellBonus: number
  /** Placements a chain survives without a clear. */
  window: number
  /** Chain level a new chain starts at (2 = ×2). */
  start: number
  /** Bonus per cleared edge row/column. */
  edge: number
  /** Factor on the line bonus when 2+ lines clear at once. */
  multi: number
  /** Bonus for emptying the board. */
  empty: number
  /** Every 2nd tray gets a bonus 1-cell piece. */
  single: boolean
  hold: boolean
  /** A free redeal at the start of each stage. */
  stageRedeal: boolean
  /** A stage clear wipes the fullest row. */
  wipeRow: boolean
  /** Row+column crossing also clears the 4 diagonal neighbours. */
  spread: boolean
  /** Extra fullest rows a Cứu bàn clears. */
  reviveRows: number
  /** Uses a correct tool answer gives. */
  charges: number
}

export interface Upgrade {
  id: string
  name: string
  text: string
  rarity: Rarity
  fx: Partial<Fx>
}

const small = (p: PieceDef) => p.cells.length <= 3

export const UPGRADES: readonly Upgrade[] = [
  { id: 'khoi-nho', name: 'Khối nhỏ', text: 'Khối 1–3 ô xuất hiện nhiều hơn 25%', rarity: 0, fx: { weightMul: (p) => (small(p) ? 1.25 : 1) } },
  { id: 'them-diem', name: 'Thêm điểm', text: '+5 điểm cho mỗi ô đặt xuống', rarity: 0, fx: { cellBonus: 5 } },
  { id: 'giu-chuoi', name: 'Giữ chuỗi', text: 'Chuỗi sống được 4 lượt đặt', rarity: 0, fx: { window: 4 } },
  { id: 'xoa-mep', name: 'Xóa mép', text: 'Xóa hàng hoặc cột ở mép: +60', rarity: 0, fx: { edge: 60 } },
  { id: 'bot-kho', name: 'Bớt khó', text: 'Khối vuông 3×3 ít gặp một nửa', rarity: 0, fx: { weightMul: (p) => (p.kind === 'O3' ? 0.5 : 1) } },
  { id: 'khoi-don', name: 'Khối đơn', text: 'Cứ hai lượt, thêm một khối 1 ô', rarity: 0, fx: { single: true } },
  { id: 'xoa-doi', name: 'Xóa đôi', text: 'Xóa 2 đường trở lên một lần: ×1,5', rarity: 1, fx: { multi: 1.5 } },
  { id: 'doi-tay', name: 'Đổi tay', text: 'Đổi miễn phí khi bắt đầu mỗi chặng', rarity: 1, fx: { stageRedeal: true } },
  { id: 'giu-cho', name: 'Giữ chỗ', text: 'Một ô cất khối: chạm khối để cất', rarity: 1, fx: { hold: true } },
  { id: 'lan-o', name: 'Lan ô', text: 'Hàng và cột cắt nhau xóa thêm 4 ô chéo', rarity: 1, fx: { spread: true } },
  { id: 'khoi-chuoi', name: 'Khởi chuỗi', text: 'Chuỗi mới bắt đầu ở ×2', rarity: 1, fx: { start: 2 } },
  { id: 'nap-nhanh', name: 'Nạp nhanh', text: 'Trả lời đúng được dùng công cụ 2 lần', rarity: 2, fx: { charges: 2 } },
  { id: 'xoa-sach', name: 'Xóa sạch', text: 'Bàn trống hẳn: +800, giữ chuỗi', rarity: 2, fx: { empty: 800 } },
  { id: 'don-hang', name: 'Dọn hàng', text: 'Mỗi lần qua chặng, xóa hàng đầy nhất', rarity: 2, fx: { wipeRow: true } },
  { id: 'cuu-them', name: 'Cứu thêm', text: '+1 Cứu bàn, mỗi lần cứu xóa thêm 2 hàng', rarity: 2, fx: { reviveRows: 2 } },
]

export const UPGRADE_BY_ID = new Map(UPGRADES.map((u) => [u.id, u]))

const BASE: Fx = {
  weightMul: () => 1, cellBonus: 0, window: 3, start: 0, edge: 0, multi: 1, empty: 0,
  single: false, hold: false, stageRedeal: false, wipeRow: false, spread: false, reviveRows: 0, charges: 1,
}

/** Fold the active upgrades into one effect set. */
export function effects(run: Pick<RunState, 'up'>): Fx {
  const f: Fx = { ...BASE }
  const muls: ((p: PieceDef) => number)[] = []
  for (const id of run.up) {
    const u = UPGRADE_BY_ID.get(id)
    if (!u) continue
    const x = u.fx
    if (x.weightMul) muls.push(x.weightMul)
    f.cellBonus += x.cellBonus ?? 0
    f.window = Math.max(f.window, x.window ?? 0)
    f.start = Math.max(f.start, x.start ?? 0)
    f.edge += x.edge ?? 0
    f.multi *= x.multi ?? 1
    f.empty += x.empty ?? 0
    f.reviveRows += x.reviveRows ?? 0
    f.charges = Math.max(f.charges, x.charges ?? 1)
    f.single ||= !!x.single
    f.hold ||= !!x.hold
    f.stageRedeal ||= !!x.stageRedeal
    f.wipeRow ||= !!x.wipeRow
    f.spread ||= !!x.spread
  }
  f.weightMul = (p) => muls.reduce((w, m) => w * m(p), 1)
  return f
}

/** Odds of each rarity on a fresh card. */
const ODDS: readonly number[] = [60, 30, 10]

/**
 * Three distinct upgrades the run does not have yet. Seeded from the run seed, stage and `nonce`
 * (not from run.rng), so offers never disturb the deal and a daily run offers the same cards.
 * `raise` lifts every card one rarity (Hiếm stays Hiếm); a new `nonce` rerolls.
 */
export function offer(run: Pick<RunState, 'up' | 'seed' | 'stage'>, nonce = 0, raise = false): Upgrade[] {
  const rng = makeRng(run.seed ^ seedFrom(`offer:${run.stage}:${nonce}`))
  const out: Upgrade[] = []
  const free = () => UPGRADES.filter((u) => !run.up.includes(u.id) && !out.includes(u))
  for (let k = 0; k < 3; k++) {
    let r = next(rng) * 100
    let rarity = 0
    while (rarity < 2 && (r -= ODDS[rarity]) >= 0) rarity++
    if (raise) rarity = Math.min(2, rarity + 1)
    const all = free()
    if (!all.length) break
    // walk down, then up, from the wanted rarity until some upgrade is left
    const order = [rarity, rarity - 1, rarity - 2, rarity + 1].filter((x) => x >= 0 && x <= 2)
    const pool = order.map((x) => all.filter((u) => u.rarity === x)).find((l) => l.length) ?? all
    out.push(pool[Math.floor(next(rng) * pool.length)])
  }
  return out
}

/** Take an upgrade. False when full, unknown or already owned. */
export function pickUpgrade(run: RunState, id: string): boolean {
  if (run.up.length >= MAX_ACTIVE || run.up.includes(id) || !UPGRADE_BY_ID.has(id)) return false
  run.up.push(id)
  if (id === 'cuu-them') run.revives++
  if (id === 'doi-tay') run.redeals++
  return true
}
