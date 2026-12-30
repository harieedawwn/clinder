import { describe, expect, it } from 'vitest'
import { WORLD } from './config'
import { SHAPE_BY_ID, SHAPES, SIZES } from './pieces'
import { canPlace, fitsAnywhere, fullRuns, lineMap, occupancy, simulate } from './pit'
import { genWorld } from './gen'
import { area, FLOOR, LAYERS, DIRT, ORE } from './terrain'
import { at, carve, rockWorld } from './testkit'

// an irregular pit:   # # # . # #
//                     # . . . # .
//                     # # # # # .
const ROWS = ['###.##', '#...#.', '#####.']
const world = () => carve(rockWorld(), 0, 0, ROWS)
const cells = (w: ReturnType<typeof world>) => lineMap(w).runs.map((r) => r.map((i) => `${i % 24},${Math.floor(i / 24)}`).join(' '))

describe('lines on an irregular pit', () => {
  it('are the maximal runs of floor, length 2 and up, both ways', () => {
    expect(cells(world()).sort()).toEqual(
      [
        '0,0 1,0 2,0',
        '4,0 5,0',
        '0,2 1,2 2,2 3,2 4,2',
        '0,0 0,1 0,2',
        '4,0 4,1 4,2',
      ].sort(),
    )
  })

  it('clear only when completely filled; single cells are never a line', () => {
    const w = world()
    const lines = lineMap(w)
    const occ = occupancy(w)
    occ[at(0, 0)] = occ[at(1, 0)] = 1
    expect(fullRuns(occ, lines, [at(0, 0), at(1, 0)])).toEqual([])
    const after = simulate(occ, lines, [at(2, 0)])
    expect(after.cleared).toHaveLength(1)
    expect(after.occ[at(0, 0)]).toBe(0)
    // the lone cell at (5,0)'s column has no vertical run
    expect(lines.through[at(5, 0)]).toHaveLength(1)
    expect(lines.through[at(2, 0)]).toHaveLength(1)
  })

  it('a crossing clears both runs at once', () => {
    const w = world()
    const lines = lineMap(w)
    const occ = occupancy(w)
    for (const i of [at(1, 0), at(2, 0), at(0, 1), at(0, 2)]) occ[i] = 1
    const r = simulate(occ, lines, [at(0, 0)])
    expect(r.cleared).toHaveLength(2)
    expect(r.occ[at(0, 2)]).toBe(0)
  })

  it('pieces only fit on empty floor', () => {
    const w = world()
    const domino = SHAPE_BY_ID.get('I2-0')!.cells
    expect(canPlace(occupancy(w), 24, domino, 0, 0)).toBe(true)
    expect(canPlace(occupancy(w), 24, domino, 2, 0)).toBe(false) // terrain at (3,0)
    expect(canPlace(occupancy(w), 24, domino, 23, 0)).toBe(false)
    expect(canPlace(occupancy(w, [{ at: at(1, 0) }]), 24, domino, 0, 0)).toBe(false) // a bomb is in the way
    w.ink[at(1, 0)] = 3
    expect(canPlace(occupancy(w), 24, domino, 0, 0)).toBe(false)
    expect(fitsAnywhere(occupancy(w), 24, SHAPE_BY_ID.get('I5-0')!.cells)).toBe(true)
    expect(fitsAnywhere(occupancy(w), 24, SHAPE_BY_ID.get('O4-0')!.cells)).toBe(false)
  })
})

describe('pieces', () => {
  it('cover sizes 1 to 5 with unique ids and shapes', () => {
    for (const s of SIZES) expect(SHAPES.some((p) => p.size === s)).toBe(true)
    expect(new Set(SHAPES.map((s) => s.id)).size).toBe(SHAPES.length)
    expect(new Set(SHAPES.map((s) => s.cells.join(';'))).size).toBe(SHAPES.length)
    for (const s of SHAPES) expect(s.cells).toHaveLength(s.size)
  })
})

describe('world', () => {
  it('is seeded, soft around the 2×2 pit and harder outward', () => {
    expect(genWorld(7)).toEqual(genWorld(7))
    expect(genWorld(7)).not.toEqual(genWorld(8))
    for (let seed = 0; seed < 50; seed++) {
      const w = genWorld(seed)
      expect(area(w)).toBe(4)
      let near = 0
      let ringLayers = [0, 0]
      let ringCells = [0, 0]
      for (let i = 0; i < w.kind.length; i++) {
        const d = Math.max(Math.abs((i % WORLD) - (WORLD - 1) / 2), Math.abs(Math.floor(i / WORLD) - (WORLD - 1) / 2))
        if (d === 0.5) expect(w.kind[i]).toBe(FLOOR)
        else {
          expect(w.hp[i]).toBe(LAYERS[w.kind[i]])
          if (d <= 1.5) expect(w.kind[i]).toBe(DIRT)
        }
        if (w.kind[i] === ORE && d <= 4.5) near++
        const ring = d < 4 ? 0 : d > 11 ? 1 : -1
        if (ring >= 0) {
          ringLayers[ring] += w.hp[i]
          ringCells[ring]++
        }
      }
      expect(near).toBeGreaterThanOrEqual(1)
      expect(ringLayers[1] / ringCells[1]).toBeGreaterThan((ringLayers[0] / ringCells[0]) * 2)
    }
  })
})
