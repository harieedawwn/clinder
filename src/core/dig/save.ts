// Autosave: a run is plain JSON. Loading checks everything the engine indexes into, and rejects the rest.
import { BOMB_IDS } from './bombs'
import { INKS, MAX_BOOST, MAX_CHARGES, MAX_LEVEL, MAX_SLOTS, MAX_TIER, MIN_ITEMS, SLOTS0, TIMER, TRAY, WORLD } from './config'
import { reconcile } from './learn'
import { SHAPE_BY_ID, SIZES } from './pieces'
import { FLOOR, LAYERS } from './terrain'
import type { RunState } from './types'

export const serialize = (run: RunState): string => JSON.stringify(run)

type Obj = Record<string, unknown>
const obj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max
const list = (v: unknown, ok: (x: unknown) => boolean, min = 0, max = 100_000): boolean =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every(ok)
const bomb = (v: unknown): boolean => (BOMB_IDS as readonly unknown[]).includes(v)
const shape = (v: unknown): boolean => typeof v === 'string' && SHAPE_BY_ID.has(v)
const text = (v: unknown): boolean => typeof v === 'string'

function worldOk(w: unknown): boolean {
  const n = WORLD * WORLD
  if (!obj(w) || w.w !== WORLD || w.h !== WORLD) return false
  const { kind, hp, ink } = w
  if (!list(kind, (k) => int(k, 0, LAYERS.length - 1), n, n)) return false
  const kinds = kind as number[]
  return (
    Array.isArray(hp) && hp.length === n && hp.every((v, i) => (kinds[i] === FLOOR ? v === 0 : int(v, 1, LAYERS[kinds[i]]))) &&
    Array.isArray(ink) && ink.length === n && ink.every((v, i) => (kinds[i] === FLOOR ? int(v, 0, INKS) : v === 0))
  )
}

function learnOk(l: unknown): boolean {
  if (!obj(l) || !['smart', 'seq', 'random'].includes(l.order as string)) return false
  if (!list(l.ids, text, MIN_ITEMS) || !obj(l.mem)) return false
  const mem = l.mem
  const memOk = (l.ids as string[]).every((id) => {
    const m = mem[id]
    return obj(m) && int(m.box, 0, 3) && int(m.due) && int(m.wrong) && int(m.seen) && int(m.since, -1) && typeof m.mastered === 'boolean'
  })
  return memOk && int(l.turn) && int(l.cursor) && list(l.bag, text) && list(l.recent, text, 0, 4)
}

function valid(r: unknown): boolean {
  if (!obj(r) || r.v !== 1 || !int(r.seed, -(2 ** 31), 2 ** 31) || !obj(r.rng) || !int(r.rng.s, -(2 ** 31), 2 ** 31)) return false
  if (!worldOk(r.world) || !learnOk(r.learn)) return false
  const kind = (r.world as { kind: number[] }).kind
  const onFloor = (v: unknown) => int(v, 0, kind.length - 1) && kind[v] === FLOOR
  if (!int(r.slots, SLOTS0, MAX_SLOTS) || !list(r.inv, bomb, 0, r.slots)) return false
  const armed = (a: unknown) =>
    obj(a) && bomb(a.type) && onFloor(a.at) && int(a.dir, 0, 3) && (a.timer === undefined || int(a.timer, 1, TIMER))
  if (!list(r.armed, armed, 0, kind.length) || new Set((r.armed as { at: number }[]).map((a) => a.at)).size !== (r.armed as unknown[]).length) return false
  if (!obj(r.levels) || !Object.entries(r.levels).every(([k, v]) => bomb(k) && int(v, 2, MAX_LEVEL))) return false
  const piece = (p: unknown) => p === null || (obj(p) && shape(p.id) && int(p.ink, 1, INKS))
  if (!list(r.tray, piece, TRAY, TRAY) || (r.tray as unknown[]).every((p) => p === null)) return false
  if (!obj(r.bags) || !Object.entries(r.bags).every(([k, v]) => SIZES.some((s) => String(s) === k) && list(v, shape))) return false
  if (!list(r.recent, shape, 0, TRAY)) return false
  const ids = (r.learn as { ids: string[] }).ids
  if (r.ask !== null) {
    const a = r.ask
    if (!obj(a) || (a.mode !== 'burst' && a.mode !== 'rescue') || !int(a.left, 1, MAX_CHARGES) || !int(a.right, 0, MAX_CHARGES)) return false
    if (!ids.includes(a.item as string)) return false
    if (a.mode === 'burst' && !int(r.charges, a.left, MAX_CHARGES)) return false
    // a rescue hands over a bomb, so it needs a free slot
    if (a.mode === 'rescue' && (r.inv as unknown[]).length >= r.slots) return false
  }
  const offer = r.offer
  if (offer !== null && !(obj(offer) && int(offer.tier, 1, MAX_TIER) && list(offer.choices, bomb, 1, 3))) return false
  if (!int(r.picks, 0, MAX_CHARGES) || (offer === null) !== (r.picks === 0) || (offer !== null && r.ask !== null)) return false
  const last = r.lastBomb
  if (last !== null && !(obj(last) && bomb(last.id) && int(last.lv, 0, MAX_LEVEL - 1))) return false
  if (!int(r.charges, 0, MAX_CHARGES) || !int(r.boost, 0, MAX_BOOST)) return false
  if (!['energy', 'coins', 'rerolls', 'combo', 'streak', 'dry', 'score'].every((k) => int(r[k]))) return false
  if (typeof r.playMs !== 'number' || !(r.playMs >= 0)) return false
  if (typeof r.rescued !== 'boolean' || typeof r.won !== 'boolean' || (r.status !== 'playing' && r.status !== 'over')) return false
  const stats = r.stats
  return obj(stats) && ['placed', 'lines', 'bombs', 'broken', 'bestChain', 'bestStreak', 'questions'].every((k) => int(stats[k]))
}

/**
 * Null for anything corrupt: the caller starts a fresh run. `ids` = poolIds(set) as it is now; a set edited
 * since the save keeps the world and drops the memory of removed questions.
 */
export function deserialize(saved: string, ids?: readonly string[]): RunState | null {
  try {
    const parsed: unknown = JSON.parse(saved)
    if (!valid(parsed)) return null
    const run = parsed as RunState
    if (ids) {
      if (ids.length < MIN_ITEMS) return null
      reconcile(run.learn, ids)
      // the question on screen was deleted: ask a remaining one
      if (run.ask && !ids.includes(run.ask.item)) run.ask.item = ids[0]
    }
    return run
  } catch {
    return null
  }
}
