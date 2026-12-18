import { describe, expect, it } from 'vitest'
import { availableModes, modeHint, MODES } from './registry'

describe('mode registry', () => {
  it('hides unavailable modes', () => {
    expect(availableModes({ scored: 0, study: 0 }).map((m) => m.id)).toEqual(['read'])
    expect(availableModes({ scored: 5, study: 0 }).map((m) => m.id)).toEqual(['practice', 'test', 'read'])
    expect(availableModes({ scored: 5, study: 2 }).map((m) => m.id)).toEqual(['practice', 'test', 'cards', 'read'])
    expect(availableModes({ scored: 5, study: 0, due: 3 }).map((m) => m.id)).toEqual(['practice', 'test', 'review', 'read'])
    expect(availableModes({ scored: 0, study: 0, mind: 4 }).map((m) => m.id)).toEqual(['cards', 'read'])
  })

  it('challenge needs 10 drawable items', () => {
    expect(availableModes({ scored: 9, study: 0, quick: 9 }).map((m) => m.id)).not.toContain('challenge')
    expect(availableModes({ scored: 10, study: 0, quick: 10 }).map((m) => m.id)).toContain('challenge')
  })

  it('Xếp khối needs 6 askable items', () => {
    expect(availableModes({ scored: 5, study: 0, blocks: 5 }).map((m) => m.id)).not.toContain('blocks')
    expect(availableModes({ scored: 6, study: 0, blocks: 6 }).map((m) => m.id)).toContain('blocks')
    expect(MODES.find((m) => m.id === 'blocks')!.run).toMatchObject({ kind: 'route' })
  })

  it('review hint shows the due count', () => {
    const m = MODES.find((x) => x.id === 'review')!
    expect(modeHint(m, { scored: 5, study: 0, due: 8 })).toBe('8 câu đến hạn')
  })
})
