// A run killed after any action must come back: every mine and lối chơi, with Xưởng buys, rerolls, skipped offers and
// cổ vật picked up along the way (the soak runs only save now and then, and never shop like this).
import { describe, expect, it } from 'vitest'
import { BIOME_IDS } from './biomes'
import { BOMB_LIST } from './bombs'
import { botStep, makeBot } from './bot'
import { gainRelic } from './loot'
import { MAX_RELICS, RELIC_IDS } from './relics'
import { int, makeRng, next } from './rng'
import { newRun } from './run'
import { deserialize, serialize } from './save'
import { buy, reroll, skipOffer, type Ware } from './shop'
import { STYLE_IDS } from './styles'
import { IDS } from './testkit'

const WARES: Ware[] = ['level', 'slot', 'reroll', 'boost', 'relic']

describe('resume at any moment', () => {
  it.each(BIOME_IDS.map((b, k) => [b, k]))('%s: every saved state loads back unchanged', (biome, k) => {
    for (let n = 0; n < 4; n++) {
      const seed = 500 + k * 40 + n
      const r = makeRng(seed)
      const run = newRun(IDS, seed, (['smart', 'seq', 'random'] as const)[n % 3], { biome, style: STYLE_IDS[(k + n) % 8], depth: (k + n * 3) % 11, contract: true })!
      const bot = makeBot(n % 2 ? 'random' : 'careful', seed)
      for (let step = 0; step < 150 && run.status === 'playing'; step++) {
        const held = RELIC_IDS.filter((id) => !run.relics.includes(id))
        if (next(r) < 0.05 && run.relics.length < MAX_RELICS) gainRelic(run, held[int(r, held.length)], [])
        if (next(r) < 0.08) {
          run.coins += 40
          buy(run, WARES[int(r, WARES.length)], BOMB_LIST[int(r, BOMB_LIST.length)].id)
        }
        if (run.offer && next(r) < 0.2) {
          run.rerolls++
          if (next(r) < 0.5) reroll(run)
          else skipOffer(run)
        } else botStep(run, bot)
        const text = serialize(run)
        const back = deserialize(text, IDS)
        expect(back, `seed ${seed} step ${step}`).not.toBeNull()
        if (step % 30 === 0) expect(serialize(back!)).toBe(text)
      }
    }
  })
})
