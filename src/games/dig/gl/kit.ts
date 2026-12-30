// What every casing shares.
import * as THREE from 'three'
import { ball, part } from './geo'

export const TIER_COL: Record<number, string> = { 1: '#a9b4c6', 2: '#6fcf7c', 3: '#5aa7f0', 4: '#a97bf0', 5: '#f6c044' }

export type Parts = THREE.BufferGeometry[]

/** Rope that leans out of the cap, with a live tip. */
export function fuse(out: Parts, y: number, lean = 1): void {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y, 0), new THREE.Vector3(0.02, y + 0.2, 0), new THREE.Vector3(0.17 * lean, y + 0.2, -0.06))
  out.push(part(new THREE.TubeGeometry(curve, 8, 0.028, 6), '#e8d3a4'))
  out.push(part(ball(0.06, 1).translate(0.17 * lean, y + 0.205, -0.06), '#ffb13d', { glow: 1 }))
  out.push(part(ball(0.032, 1).translate(0.18 * lean, y + 0.225, -0.06), '#fff6c8', { glow: 1 }))
}
