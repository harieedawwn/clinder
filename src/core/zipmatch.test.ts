import { describe, expect, it } from 'vitest'
import { matchPictures } from './zipmatch'

describe('matchPictures', () => {
  it('matches by file name (case, folder, extension ignored) and rewrites to anh:N, keeping crop', () => {
    const r = matchPictures('![a](anh:Hinh-3-2.PNG@10,10,50,50) ![b](anh:hinh-3-2) ![c](anh:so-do)', ['x/hinh-3-2.png', 'so-do.jpg'])
    expect(r.text).toBe('![a](anh:1@10,10,50,50) ![b](anh:1) ![c](anh:2)')
    expect([...r.assign]).toEqual([[1, 0], [2, 1]])
    expect(r.unused).toEqual([])
  })
  it('matches numbers to names holding the number', () => {
    const r = matchPictures('![](anh:1) ![](anh:2) ![](anh:3)', ['hinh_03.webp', 'anh-2.jpg', '1.png'])
    expect([...r.assign].sort()).toEqual([[1, 2], [2, 1], [3, 0]])
  })
  it('fills missing numbers with unnumbered pictures in name order, reports leftovers and missing', () => {
    const r = matchPictures('![](anh:1) ![](anh:2) ![](anh:3)', ['b.png', 'a.png', 'c.png', 'd.png', '1.png'])
    expect(r.assign.get(1)).toBe(4)
    expect(r.assign.get(2)).toBe(1)
    expect(r.assign.get(3)).toBe(0)
    expect(r.unused).toEqual(['c.png', 'd.png'])
    const m = matchPictures('![](anh:1) ![](anh:gone.png)', [])
    expect(m.missing.sort()).toEqual(['1', 'gone.png'])
  })
  it('named numbers avoid clashing with explicit numeric refs', () => {
    const r = matchPictures('![](anh:1) ![](anh:fig.png)', ['1.png', 'fig.png'])
    expect(r.text).toBe('![](anh:1) ![](anh:2)')
    expect(r.assign.get(1)).toBe(0)
    expect(r.assign.get(2)).toBe(1)
  })
})
