import { describe, expect, it } from 'vitest'
import { availableModes, MODES } from './registry'

describe('mode registry', () => {
  it('hides unavailable modes', () => {
    expect(availableModes({ scored: 0, study: 0 }).map((m) => m.id)).toEqual(['read'])
    expect(availableModes({ scored: 5, study: 0 }).map((m) => m.id)).toEqual(['practice', 'test', 'read'])
    expect(availableModes({ scored: 5, study: 2 }).map((m) => m.id)).toEqual(['practice', 'test', 'cards', 'read'])
    expect(availableModes({ scored: 0, study: 0, mind: 4 }).map((m) => m.id)).toEqual(['cards', 'read'])
  })

  it('Xếp khối needs 6 askable items', () => {
    expect(availableModes({ scored: 5, study: 0, blocks: 5 }).map((m) => m.id)).not.toContain('blocks')
    expect(availableModes({ scored: 6, study: 0, blocks: 6 }).map((m) => m.id)).toContain('blocks')
    expect(MODES.find((m) => m.id === 'blocks')!.run).toMatchObject({ kind: 'route' })
  })
})
