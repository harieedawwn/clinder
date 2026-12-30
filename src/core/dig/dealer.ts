// The fair dealer (spec §3): looks random, never streaks, and deals a tray that can be placed whenever one exists.
import { INKS, TRAY } from './config'
import { SHAPES, SHAPE_BY_ID, SIZES, type Shape } from './pieces'
import { fitsAnywhere, positions, cellIndices, simulate, type Lines } from './pit'
import { next, shuffleInPlace, weighted, type Rng } from './rng'

export interface TrayPiece {
  /** Shape id (pieces.ts). */
  id: string
  /** 1..6 highlighter ink. */
  ink: number
}

/** Longest allowed run of the same shape across deals. */
export const MAX_STREAK = 3

export interface DealState {
  rng: Rng
  /** Shuffle bag per piece size: ids not yet drawn from the current round. */
  bags: Record<string, string[]>
  /** Last dealt ids, newest last. */
  recent: string[]
}

export interface DealContext {
  occ: Uint8Array
  w: number
  lines: Lines
  area: number
  /** Placements since the last line clear, or the player just needed a rescue. */
  struggling: boolean
}

/** Share of each size (1..5) by pit area: the big pieces arrive as the pit grows. */
export function sizeWeights(area: number): number[] {
  if (area <= 6) return [45, 55, 0, 0, 0]
  if (area <= 12) return [28, 44, 28, 0, 0]
  if (area <= 24) return [14, 30, 36, 20, 0]
  if (area <= 50) return [8, 22, 34, 28, 8]
  return [5, 16, 30, 33, 16]
}

export type Temper = 'normal' | 'help' | 'tricky'

export function temper(ctx: DealContext, roll: number): Temper {
  let floorFilled = 0
  for (const i of ctx.lines.through.keys()) if (ctx.lines.through[i].length && ctx.occ[i]) floorFilled++
  const dense = floorFilled / Math.max(1, ctx.area) > 0.55
  if (dense || ctx.struggling) return 'help'
  return roll < 0.12 ? 'tricky' : 'normal'
}

function tempered(area: number, t: Temper): number[] {
  const k = t === 'help' ? [2.5, 1.8, 1, 0.5, 0.25] : t === 'tricky' ? [0.3, 0.6, 1, 1.6, 1.8] : [1, 1, 1, 1, 1]
  return sizeWeights(area).map((w, i) => w * k[i])
}

function draw(state: DealState, bags: Record<string, string[]>, size: number, ok: (id: string) => boolean): string | null {
  const bag = (bags[size] ??= [])
  if (!bag.some(ok)) {
    const fresh = SHAPES.filter((s) => s.size === size).map((s) => s.id)
    bags[size] = shuffleInPlace(state.rng, fresh)
  }
  const list = bags[size]
  for (let i = list.length - 1; i >= 0; i--) if (ok(list[i])) return list.splice(i, 1)[0]
  return null
}

/** True when adding `id` after `recent` would show the same shape more than MAX_STREAK times in a row. */
export function breaksStreak(recent: readonly string[], id: string): boolean {
  return recent.length >= MAX_STREAK && recent.slice(-MAX_STREAK).every((r) => r === id)
}

/** An order (and spots) exists that places every shape, with lines clearing in between. */
export function placeableAll(occ: Uint8Array, w: number, lines: Lines, shapes: readonly Shape[], budget = { n: 600 }): boolean {
  if (!shapes.length) return true
  for (let i = 0; i < shapes.length; i++) {
    if (shapes.indexOf(shapes[i]) !== i) continue
    const rest = shapes.filter((_, j) => j !== i)
    for (const p of positions(occ, w, shapes[i].cells)) {
      if (budget.n-- <= 0) return false
      const after = simulate(occ, lines, cellIndices(w, shapes[i].cells, p % w, Math.floor(p / w)))
      if (placeableAll(after.occ, w, lines, rest, budget)) return true
    }
  }
  return false
}

/** Builds a placeable tray piece by piece, smallest first, when random draws failed. */
function construct(state: DealState, ctx: DealContext): string[] {
  const order = shuffleInPlace(state.rng, [...SHAPES]).sort((a, b) => a.size - b.size)
  let best: string[] = []
  let budget = 300
  const go = (occ: Uint8Array, seq: string[]): boolean => {
    if (seq.length > best.length) best = seq
    if (seq.length === TRAY) return true
    for (const s of order) {
      if (breaksStreak([...state.recent, ...seq], s.id)) continue
      const spots = positions(occ, ctx.w, s.cells)
      // line-completing spots first: they open room for the rest
      const moves = spots.map((p) => simulate(occ, ctx.lines, cellIndices(ctx.w, s.cells, p % ctx.w, Math.floor(p / ctx.w))))
      moves.sort((a, b) => b.cleared.length - a.cleared.length)
      for (const m of moves.slice(0, 6)) {
        if (budget-- <= 0) return false
        if (go(m.occ, [...seq, s.id])) return true
      }
    }
    return false
  }
  go(ctx.occ, [])
  return best
}

/** Order the tray randomly while never showing a fourth repeat. */
function arrange(state: DealState, ids: string[]): string[] {
  for (let a = 0; a < 8; a++) {
    const order = shuffleInPlace(state.rng, [...ids])
    const seen = [...state.recent]
    if (order.every((id) => (breaksStreak(seen, id) ? false : (seen.push(id), true)))) return order
  }
  // the order they were drawn in was checked shape by shape
  return ids
}

function finish(state: DealState, ids: string[]): TrayPiece[] {
  const inks = shuffleInPlace(state.rng, Array.from({ length: INKS }, (_, i) => i + 1))
  const ordered = arrange(state, ids)
  state.recent = [...state.recent, ...ordered].slice(-MAX_STREAK)
  return ordered.map((id, i) => ({ id, ink: inks[i] }))
}

/** The same board cut down to the free cells: the search scans dozens of cells instead of the whole 40×40 world. */
function crop(ctx: DealContext): DealContext {
  const { occ, w, lines } = ctx
  let x0 = w, x1 = -1, y0 = Infinity, y1 = -1
  for (let i = 0; i < occ.length; i++) {
    // cells of a run may be full now and free again after a clear
    if (occ[i] && !lines.through[i].length) continue
    const x = i % w
    const y = (i - x) / w
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  if (x1 < 0) return ctx
  const cw = x1 - x0 + 1
  const small = new Uint8Array(cw * (y1 - y0 + 1))
  const through: number[][] = []
  for (let k = 0; k < small.length; k++) {
    const i = (Math.floor(k / cw) + y0) * w + (k % cw) + x0
    small[k] = occ[i]
    through.push(lines.through[i])
  }
  const runs = lines.runs.map((r) => r.map((i) => (Math.floor(i / w) - y0) * cw + (i % w) - x0))
  return { ...ctx, occ: small, w: cw, lines: { runs, through } }
}

export function deal(state: DealState, full: DealContext): TrayPiece[] {
  const ctx = crop(full)
  const t = temper(ctx, next(state.rng))
  const fits = new Set(SHAPES.filter((s) => fitsAnywhere(ctx.occ, ctx.w, s.cells)).map((s) => s.id))

  for (let a = 0; a < 16; a++) {
    // from the second half on, only shapes that fit right now and gentler sizes
    const tight = a >= 8
    const weights = tempered(ctx.area, tight ? 'help' : t)
    const bags = Object.fromEntries(Object.entries(state.bags).map(([k, v]) => [k, v.slice()]))
    const ids: string[] = []
    while (ids.length < TRAY) {
      const open = SIZES.map((s, i) => (weights[i] && (!tight || SHAPES.some((p) => p.size === s && fits.has(p.id))) ? weights[i] : 0))
      if (!open.some(Boolean)) break
      const size = SIZES[weighted(state.rng, open)]
      const id = draw(state, bags, size, (x) => (!tight || fits.has(x)) && !breaksStreak([...state.recent, ...ids], x))
      if (id) ids.push(id)
      else if (tight) break
    }
    if (ids.length < TRAY) continue
    if (!placeableAll(ctx.occ, ctx.w, ctx.lines, ids.map((id) => SHAPE_BY_ID.get(id)!))) continue
    state.bags = bags
    return finish(state, ids)
  }

  const ids = construct(state, ctx)
  // no full tray exists: fill up with anything, keeping at least the pieces that can go
  const sizes = sizeWeights(ctx.area)
  for (let guard = 0; ids.length < TRAY && guard < 50; guard++) {
    const id = draw(state, state.bags, SIZES[weighted(state.rng, sizes)], (x) => !breaksStreak([...state.recent, ...ids], x))
    if (id) ids.push(id)
  }
  return finish(state, ids)
}
