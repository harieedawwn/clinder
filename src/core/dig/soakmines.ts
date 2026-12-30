// Test helper: every mine with three lối chơi (all eight covered), measured against plain Đồi cỏ.
import { describe, expect, it } from 'vitest'
import { BIOME_IDS, type BiomeId } from './biomes'
import { soak } from './soakkit'
import { STYLE_IDS } from './styles'

const CAREFUL = 16
const RANDOM = 8
const ACTIONS = 300

export function soakMines(biomes: readonly BiomeId[]): void {
  describe(`soak: ${biomes.join(', ')}`, () => {
    let base = 0
    const baseline = () => (base ||= soak('careful', 1, {}, CAREFUL, ACTIONS).pace)

    for (const biome of biomes) {
      it(`${biome}: careful rarely loses, random often does, questions keep their pace`, { timeout: 240_000 }, () => {
        let lost = 0
        const at = BIOME_IDS.indexOf(biome) * 3
        for (let k = 0; k < 3; k++) {
          const setup = { biome, style: STYLE_IDS[(at + k) % STYLE_IDS.length], contract: true }
          const careful = soak('careful', 1, setup, CAREFUL, ACTIONS)
          lost += careful.lost
          const ratio = careful.pace / baseline()
          expect(ratio, `${biome}/${setup.style} pace`).toBeGreaterThan(0.8)
          expect(ratio, `${biome}/${setup.style} pace`).toBeLessThan(1.2)
          expect(soak('random', 1, setup, RANDOM, ACTIONS).lost / RANDOM, `${biome}/${setup.style} random`).toBeGreaterThan(0.25)
        }
        expect(lost / (3 * CAREFUL)).toBeLessThan(0.03)
      })
    }
  })
}
