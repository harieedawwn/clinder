import { describe, expect, it } from 'vitest'
import { IMG_OK, imageSize, joinImages, parseCrop, refNumbers, refsIn, setCrop, splitImages } from './images'
import { parse } from './parse'
import { LINK_SOFT_MAX, linkMode, payloadFits } from './share'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAFCAYAAAB91L6VAAAAEklEQVR4nGNgGAWjYBSMglEAAAMCAAF1Kd5xAAAAAElFTkSuQmCC'
const base = `# Bộ có ảnh\n\n--- mcq\nHình sau?\n![Hình 3.2](anh:1@12,30,50,40)\n+ a\n- b\n?? vì sao\n`

describe('images', () => {
  it('splits @anh lines out of the text and joins them back', () => {
    const src = `${base}\n@anh 1: ${PNG}\n@anh 2: data:image/gif;base64,AAAA\n`
    const d = splitImages(src)
    expect(d.text).not.toContain('@anh')
    expect([...d.images.keys()]).toEqual([1])
    expect(d.bad).toHaveLength(1)
    expect(splitImages(joinImages(d.text, d.images)).images.get(1)).toBe(PNG)
  })

  it('parser exposes images, keeps them out of the question and keeps line numbers', () => {
    const { set, issues } = parse(`${base}\n@anh 1: ${PNG}\n`)
    expect(set.images.get(1)).toBe(PNG)
    expect(set.items[0].prompt).not.toContain('base64')
    expect(set.items[0].line).toBe(3)
    expect(issues.map((i) => i.code)).not.toContain('W_IMG_MISSING')
  })

  it('warns about missing pictures, bad MIME and clamped crops', () => {
    const codes = (s: string) => parse(s).issues.map((i) => i.code)
    expect(codes(base)).toContain('W_IMG_MISSING')
    expect(codes(`${base}\n@anh 1: data:text/html;base64,AAAA\n`)).toContain('W_IMG_MIME')
    expect(codes(base.replace('12,30,50,40', '90,30,50,400'))).toContain('W_IMG_CROP')
  })

  it('parses and clamps crops', () => {
    expect(parseCrop('12,30,50,40')?.crop).toEqual({ x: 12, y: 30, w: 50, h: 40 })
    const c = parseCrop('90,0,50,200')!
    expect(c.clamped).toBe(true)
    expect(c.crop.x + c.crop.w).toBeLessThanOrEqual(100)
    expect(parseCrop('a,b')).toBeNull()
    expect(refsIn('![x](anh:2@1,2,3,4) ![y](anh:3)').map((r) => r.n)).toEqual([2, 3])
    expect(refNumbers('![](anh:3) ![](anh:1) ![](anh:3)')).toEqual([1, 3])
  })

  it('rewrites the crop of one reference', () => {
    const t = '![a](anh:1) ![b](anh:1@1,2,3,4)'
    expect(setCrop(t, 1, 1, { x: 5, y: 6, w: 7, h: 8 })).toBe('![a](anh:1) ![b](anh:1@5,6,7,8)')
    expect(setCrop(t, 1, 0, null)).toBe(t)
  })

  it('allows only three data:image types', () => {
    expect(IMG_OK.test(PNG)).toBe(true)
    expect(IMG_OK.test('data:image/svg+xml;base64,AAAA')).toBe(false)
    expect(IMG_OK.test('data:text/html;base64,AAAA')).toBe(false)
  })

  it('reads PNG size from the header', () => expect(imageSize(PNG)).toEqual([10, 5]))

  it('never produces a #s= link for a set with pictures', () => {
    const src = `${base}\n@anh 1: ${PNG}\n`
    expect(linkMode(src, false)).toBe('file')
    expect(linkMode(src, true)).toBe('short')
    expect(linkMode(base, false)).toBe('long')
    expect(payloadFits('x'.repeat(900_000))).toBe(true)
    expect(payloadFits('x'.repeat(900_001))).toBe(false)
    expect(LINK_SOFT_MAX).toBeGreaterThan(0)
  })
})
