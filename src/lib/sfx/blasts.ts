// Explosions of Xếp khối: the user's own recording, sliced by scripts/sfx-slice.py. Never synthesized.
// Loaded when the game opens; each blast picks a take it did not just use and shifts its pitch a little.
import { audio } from '../sound'

/** Takes by weight: crisp cracks, full booms, and the one long blast with its echo. */
const SMALL = ['boom-1', 'boom-2', 'boom-3', 'boom-4']
const MID = ['boom-5', 'boom-6', 'boom-7', 'boom-8']
const LONG = 'boom-9'
const NUKE = 'nuke'
/** The nuke file opens with this much fly-in before the hit. */
export const NUKE_LEAD = 1

const files = new Map<string, ArrayBuffer>()
const takes = new Map<string, AudioBuffer>()
let loading: Promise<void> | null = null
let bus: { ctx: AudioContext; node: GainNode } | null = null
let last = ''
let lastAt = 0

/** Fetch the files; they are decoded on the first gesture, when there is a context. */
export function loadBlasts(): Promise<void> {
  loading ??= Promise.all(
    [...SMALL, ...MID, LONG, NUKE].map(async (name) => {
      const r = await fetch(`${import.meta.env.BASE_URL}sfx/${name}.mp3`)
      if (r.ok) files.set(name, await r.arrayBuffer())
    }),
  ).then(decodeBlasts).catch(() => {
    loading = null // offline: the game stays playable, and the next opening tries again
  })
  return loading
}

export async function decodeBlasts(): Promise<void> {
  const ctx = audio()
  if (!ctx) return
  const todo = [...files]
  files.clear()
  await Promise.all(todo.map(async ([name, data]) => {
    const buf = await ctx.decodeAudioData(data).catch(() => null)
    if (buf) takes.set(name, buf)
  }))
}

/** Own bus: the interface bus cuts the highs and would squash a blast. A limiter keeps chains from clipping. */
function output(ctx: AudioContext): GainNode {
  if (bus?.ctx === ctx) return bus.node
  const node = ctx.createGain()
  node.gain.value = 0.8
  const lim = ctx.createDynamicsCompressor()
  lim.threshold.value = -6
  lim.knee.value = 4
  lim.ratio.value = 12
  lim.attack.value = 0.002
  lim.release.value = 0.18
  node.connect(lim).connect(ctx.destination)
  bus = { ctx, node }
  return node
}

function start(ctx: AudioContext, name: string, at: number, rate: number, gain: number, offset = 0): void {
  const buffer = takes.get(name)
  if (!buffer) return
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.playbackRate.value = rate
  const g = ctx.createGain()
  g.gain.value = gain
  src.connect(g).connect(output(ctx))
  src.start(at, offset)
}

function pick(names: string[]): string {
  const from = names.filter((n) => n !== last)
  return (last = from[Math.floor(Math.random() * from.length)])
}

/**
 * One blast. `size` is the bomb's tier. Tiers 1–2 play one take; bigger ones layer a second take pitched down for weight.
 * The nuke is played from its fly-in: call it NUKE_LEAD seconds before the hit with `lead`.
 */
export function playBlast(size: number, opts: { gain?: number; lead?: boolean } = {}): void {
  const ctx = audio()
  if (!ctx) return
  if (files.size) void decodeBlasts()
  const t = ctx.currentTime
  // two hits on the same frame are one louder hit, not a comb filter
  if (t - lastAt < 0.045) return
  lastAt = t
  const v = opts.gain ?? 1
  const wobble = 0.95 + Math.random() * 0.1
  if (size >= 5) {
    start(ctx, NUKE, t, 1, v, opts.lead ? 0 : NUKE_LEAD - 0.01)
    start(ctx, pick(MID), t + (opts.lead ? NUKE_LEAD : 0), 0.62, 0.7 * v)
  } else if (size === 4) {
    start(ctx, LONG, t, wobble, v)
    start(ctx, pick(MID), t, 0.66 * wobble, 0.75 * v)
  } else if (size === 3) {
    start(ctx, pick(MID), t, wobble, v)
    start(ctx, pick(MID), t + 0.012, 0.7 * wobble, 0.6 * v)
  } else start(ctx, pick(size === 2 ? [...SMALL, 'boom-5'] : SMALL), t, wobble * (size === 2 ? 0.92 : 1), v)
}
