// What the mine hands out: coins (through every coin modifier), relics, chests and the other buried things.
import type { BombId } from './bombs'
import { COINS, FOSSILS } from './config'
import { count } from './contracts'
import { mods } from './perks'
import { RELICS, relicPool, type RelicId } from './relics'
import { int, next } from './rng'
import { CHEST, FLOOR, FOSSIL, HOLLOW, LAYERS, NOTHING, ORE, SPRING, VAULT, VEIN, WALL, MUSH } from './terrain'
import type { Armed, CoinSource, DigEvent, HitCell, RunState } from './types'

export function pay(run: RunState, amount: number, from: CoinSource, events: DigEvent[]): number {
  const n = Math.round(amount * mods(run).coins)
  if (n <= 0) return 0
  run.coins += n
  events.push({ e: 'coins', amount: n, from })
  return n
}

export function randomRelic(run: RunState): RelicId | null {
  const pool = relicPool(run.biome, run.relics)
  return pool.length ? pool[int(run.rng, pool.length)] : null
}

/** Turns rock into ore: half as many veins again as are still buried. */
function sproutOre(run: RunState): void {
  const { kind, find, hp } = run.world
  const rock: number[] = []
  let ores = 0
  for (let i = 0; i < kind.length; i++) {
    if (kind[i] === ORE) ores++
    else if (kind[i] !== FLOOR && kind[i] !== WALL && kind[i] !== MUSH && find[i] === NOTHING) rock.push(i)
  }
  for (let n = Math.round(ores / 2); n > 0 && rock.length; n--) {
    const i = rock.splice(int(run.rng, rock.length), 1)[0]
    kind[i] = ORE
    hp[i] = Math.min(hp[i], LAYERS[ORE])
  }
}

export function gainRelic(run: RunState, id: RelicId, events: DigEvent[]): void {
  run.relics.push(id)
  run.rescues = Math.max(0, run.rescues + (RELICS[id].perk.rescues ?? 0))
  if (id === 'dalua') sproutOre(run)
  events.push({ e: 'relic', id })
}

const CHEST_BOMBS: BombId[] = ['chuthap', 'cheo', 'chum', 'daychuyen', 'nhiet', 'song', 'tu']
const HOLLOW_BOMBS: BombId[] = ['phao', 'tron', 'chum']

function openChest(run: RunState, at: number, vault: boolean, events: DigEvent[]): void {
  run.stats.chests++
  // the first chest and every vault hold a relic
  const relic = vault || run.stats.chests === 1 || next(run.rng) < 0.6 ? randomRelic(run) : null
  if (relic) {
    events.push({ e: 'found', what: 'chest', at })
    gainRelic(run, relic, events)
  } else if (run.inv.length < run.slots) {
    const type = CHEST_BOMBS[int(run.rng, CHEST_BOMBS.length)]
    run.inv.push(type)
    events.push({ e: 'found', what: 'chest', at }, { e: 'gotBomb', type })
  } else {
    events.push({ e: 'found', what: 'chest', at })
    pay(run, COINS.chest, 'chest', events)
  }
  count(run, 'chests', events)
}

/** A spring loosens the ground around it: a layer off everything near, breaking nothing. */
function soak(run: RunState, at: number, events: DigEvent[]): void {
  const { w, h, kind, hp } = run.world
  const cells: HitCell[] = []
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const x = (at % w) + dx
      const y = Math.floor(at / w) + dy
      if (x < 0 || y < 0 || x >= w || y >= h) continue
      const i = y * w + x
      if (kind[i] === FLOOR || hp[i] <= 1) continue
      hp[i]--
      cells.push({ i, kind: kind[i], peeled: 1, broke: false, ink: 0 })
    }
  events.push({ e: 'found', what: 'spring', at })
  if (cells.length) events.push({ e: 'worn', cells, by: 'spring' })
}

/**
 * Opens everything buried in the cells just broken. Bombs from hollow rocks are returned, so the caller sets them
 * off as part of the same chain.
 */
export function unearth(run: RunState, broken: readonly number[], events: DigEvent[]): Armed[] {
  const bombs: Armed[] = []
  for (const i of broken) {
    const find = run.world.find[i]
    if (!find) continue
    run.world.find[i] = NOTHING
    if (find === CHEST || find === VAULT) openChest(run, i, find === VAULT, events)
    else if (find === HOLLOW) {
      const type = HOLLOW_BOMBS[int(run.rng, HOLLOW_BOMBS.length)]
      events.push({ e: 'found', what: 'hollow', at: i, bomb: type })
      bombs.push({ type, at: i, dir: 0 })
    } else if (find === SPRING) soak(run, i, events)
    else if (find === FOSSIL) {
      const fossil = int(run.rng, FOSSILS)
      events.push({ e: 'found', what: 'fossil', at: i, fossil })
      pay(run, COINS.fossil, 'find', events)
    } else if (find === VEIN) {
      events.push({ e: 'found', what: 'vein', at: i })
      pay(run, COINS.vein, 'find', events)
    }
  }
  return bombs
}

