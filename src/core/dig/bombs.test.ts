import { describe, expect, it } from 'vitest'
import { BOMB_IDS, BOMB_LIST, BOMBS, planBomb, type Dir, type Lv } from './bombs'
import { ICE, METAL, ORE, setCell } from './terrain'
import { at, carve, draw, rockWorld } from './testkit'

const PIT = ['####', '####', '####', '####']
const stoneWorld = () => carve(rockWorld(), 10, 10, PIT)
const ORIGIN = at(11, 11)

describe('registry', () => {
  it('has all 24 types with the tier spread of the spec', () => {
    expect(BOMB_LIST.map((b) => b.id).sort()).toEqual([...BOMB_IDS].sort())
    expect(BOMB_LIST).toHaveLength(24)
    const perTier = [1, 2, 3, 4, 5].map((t) => BOMB_LIST.filter((b) => b.tier === t).length)
    expect(perTier).toEqual([4, 5, 6, 7, 2])
    expect(new Set(BOMB_LIST.map((b) => b.name)).size).toBe(24)
  })
})

describe('blast shapes', () => {
  for (const id of BOMB_IDS) {
    it(`${id} ${BOMBS[id].name}`, () => {
      for (const lv of [0, 1, 2] as Lv[]) {
        const world = stoneWorld()
        // ore beside the pit for the bombs that care about it
        for (const [x, y] of [[14, 11], [15, 11], [9, 9]]) setCell(world, at(x, y), ORE)
        expect(`\n${draw(world, planBomb(world, id, ORIGIN, 1, lv, null), ORIGIN)}\n`).toMatchSnapshot(`level ${lv + 1}`)
      }
    })
  }

  it('every bomb clears its own cell and breaks or clears something, at every level and direction', () => {
    for (const id of BOMB_IDS) {
      for (const lv of [0, 1, 2] as Lv[]) {
        for (const dir of [0, 1, 2, 3] as Dir[]) {
          // corners of a pit touching the edge of the world
          for (const [ox, oy] of [[0, 0], [20, 20], [10, 10]]) {
            const world = carve(rockWorld(), ox, oy, PIT)
            const plan = planBomb(world, id, at(ox, oy), dir, lv, null)
            expect(plan.hits.has(at(ox, oy))).toBe(true)
            expect(plan.hits.size, `${id} lv${lv} dir${dir} @${ox},${oy}`).toBeGreaterThan(1)
            for (const i of plan.hits.keys()) expect(i >= 0 && i < world.kind.length).toBe(true)
          }
        }
      }
    }
  })

  it('never wraps across the left or right edge', () => {
    const world = carve(rockWorld(), 0, 10, ['##'])
    for (const id of BOMB_IDS) {
      if (id === 'tia' || id === 'day' || id === 'muabom' || id === 'diachan' || id === 'tenlua' || id === 'khoan' || id === 'lan') continue
      for (const i of planBomb(world, id, at(0, 10), 1, 2, null).hits.keys()) expect(i % 24).toBeLessThan(12)
    }
  })

  it('aimed bombs follow the drag direction', () => {
    for (const b of BOMB_LIST.filter((b) => b.aimed)) {
      const right = [...planBomb(stoneWorld(), b.id, ORIGIN, 1, 0, null).hits.keys()]
      const left = [...planBomb(stoneWorld(), b.id, ORIGIN, 3, 0, null).hits.keys()]
      // the beam crosses the whole map, so only its axis matters
      if (b.id === 'tia') {
        expect(right.sort()).toEqual(left.sort())
        expect([...planBomb(stoneWorld(), b.id, ORIGIN, 0, 0, null).hits.keys()].sort()).not.toEqual(right)
      } else expect(right.sort()).not.toEqual(left.sort())
    }
  })

  it('ice spreads the blast one cell, once', () => {
    const world = stoneWorld()
    setCell(world, at(11, 9), ICE)
    setCell(world, at(11, 8), ICE)
    const plan = planBomb(world, 'phao', at(11, 10), 0, 0, null)
    expect(plan.hits.get(at(11, 9))).toBe(1)
    expect(plan.hits.get(at(10, 9))).toBe(1)
    expect(plan.hits.get(at(11, 8))).toBe(1)
    // the second ice cell was only reached by the spread: it does not spread again
    expect(plan.hits.has(at(11, 7))).toBe(false)
  })

  it('Bom từ reaches every ore nearby; Bom nhiệt is hot; Dây chuyền follows connected ore', () => {
    const world = stoneWorld()
    for (const x of [14, 15, 16, 17]) setCell(world, at(x, 11), ORE)
    setCell(world, at(11, 7), METAL)
    expect(planBomb(world, 'tu', ORIGIN, 0, 0, null).hits.get(at(14, 11))).toBe(3)
    expect(planBomb(world, 'nhiet', ORIGIN, 0, 0, null).hot).toBe(true)
    const chain = planBomb(world, 'daychuyen', at(13, 11), 0, 0, null)
    for (const x of [14, 15, 16, 17]) expect(chain.hits.get(at(x, 11))).toBeGreaterThanOrEqual(3)
  })

  it('Nhân bản repeats the last bomb, stronger', () => {
    const world = stoneWorld()
    const copy = planBomb(world, 'nhanban', ORIGIN, 0, 1, { id: 'cheo', lv: 0 })
    const original = planBomb(world, 'cheo', ORIGIN, 0, 0, null)
    expect([...copy.hits.keys()].sort()).toEqual([...original.hits.keys()].sort())
    expect(copy.hits.get(at(9, 9))).toBe(original.hits.get(at(9, 9))! + 1)
  })
})
