// Numbers from the player's own device: what the FPS panel shows and the one line "Đo máy" gives to copy.
import type { Stage } from './gl/stage'

export interface Reading { fps: number; p95: number; worst: number; script: number; calls: number; triangles: number; ratio: number; level: number }

const at = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0

/** Listens to every frame drawn; `keep` is how many it remembers. */
export class Meter {
  private gaps: number[] = []
  private costs: number[] = []
  private calls = 0
  private triangles = 0
  private told = 0

  constructor(private stage: Stage, private keep: number, private onread?: (r: Reading) => void) {}

  frame = (gap: number, cost: number): void => {
    this.gaps.push(gap)
    this.costs.push(cost)
    if (this.gaps.length > this.keep) {
      this.gaps.shift()
      this.costs.shift()
    }
    const l = this.stage.load
    this.calls = this.onread ? l.calls : Math.max(this.calls, l.calls)
    this.triangles = this.onread ? l.triangles : Math.max(this.triangles, l.triangles)
    const now = performance.now()
    if (!this.onread || now - this.told < 500) return
    this.told = now
    this.onread(this.read())
  }

  read(): Reading {
    const gaps = [...this.gaps].sort((a, b) => a - b)
    const costs = [...this.costs].sort((a, b) => a - b)
    const mean = gaps.reduce((s, g) => s + g, 0) / Math.max(1, gaps.length)
    const s = this.stage
    return { fps: mean ? 1000 / mean : 0, p95: at(gaps, 0.95), worst: at(gaps, 1), script: at(costs, 0.95), calls: this.calls, triangles: this.triangles, ratio: s.sharp * s.detail.scale, level: s.governor.level }
  }
}

/** The graphics chip as the browser names it, without the wrapping. */
export function gpuName(stage: Stage): string {
  const gl = stage.context
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const full = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  return full.replace(/^ANGLE \((.*)\)$/, '$1').replace(/, (OpenGL|Vulkan|Direct3D|D3D).*$/, '').slice(0, 48)
}

function browserName(): string {
  const ua = navigator.userAgent
  const os = /Android [\d.]+/.exec(ua)?.[0] ?? (/iPhone OS [\d_]+/.exec(ua)?.[0].replace(/_/g, '.') || /Windows|Mac OS X|CrOS|Linux/.exec(ua)?.[0] || '')
  const app = /(Zalo|FBAN|Edg|SamsungBrowser|Firefox|CriOS|Chrome|Version)\/?([\d]*)/.exec(ua)
  return [os, app && `${app[1] === 'Version' ? 'Safari' : app[1]} ${app[2]}`].filter(Boolean).join(', ')
}

const vi = (n: number, digits = 0) => n.toFixed(digits).replace('.', ',')

/** One line to paste into docs/INBOX.md. `from`: the ladder level when the measurement began. */
export function summary(stage: Stage, r: Reading, from: number): string {
  return [
    'Đo máy', gpuName(stage), browserName(), `${stage.size.w}×${stage.size.h} @${vi(r.ratio, 2)}`, `${Math.round(1000 / stage.pace.refresh)} Hz`, `mức ${from}→${r.level}`,
    `${vi(r.fps)} fps`, `p95 ${vi(r.p95, 1)} ms`, `chậm nhất ${vi(r.worst)} ms`, `script ${vi(r.script, 1)} ms`, `${r.calls} lệnh vẽ`, `${vi(r.triangles / 1000)}k tam giác`,
  ].join(' · ')
}
