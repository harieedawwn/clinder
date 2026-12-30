import { expect, it } from 'vitest'
import { Clock } from './clock'

it('runs callbacks by time, equal times in the order asked, and ones added on the way', () => {
  const c = new Clock()
  const log: string[] = []
  c.at(0.3, () => log.push('c'))
  c.at(0.1, () => { log.push('a'); c.at(0, () => log.push('a+')) })
  c.at(0.2, () => log.push('b1'))
  c.at(0.2, () => log.push('b2'))
  c.step(0.25)
  expect(log).toEqual(['a', 'b1', 'b2', 'a+'])
  expect(c.busy).toBe(true)
  c.step(0.1)
  expect(log.at(-1)).toBe('c')
  expect(c.busy).toBe(false)
})

it('stops for a hit, then slows', () => {
  const c = new Clock()
  c.hold(50)
  expect(c.step(0.03)).toBe(0)
  expect(c.step(0.03)).toBe(0)
  c.slow(0.5, 0.02)
  expect(c.step(0.03)).toBeCloseTo(0.015)
  expect(c.step(0.03)).toBeCloseTo(0.03)
})
