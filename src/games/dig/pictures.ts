// Still pictures of the 3D things, for buttons, cards and Sổ mỏ. Drawn once by the stage and kept as data URLs.
import type * as THREE from 'three'
import type { BiomeId } from '../../core/dig/biomes'
import type { BombId, Lv } from '../../core/dig/bombs'
import { RELICS, type RelicId } from '../../core/dig/relics'
import { diorama } from './gl/diorama'
import { FOSSIL_NAMES, fossilGeometry, relicGeometry } from './gl/relicModels'
import type { Stage } from './gl/stage'

export interface Pictures {
  bomb: (id: BombId, lv: Lv) => string
  relic: (id: RelicId) => string
  fossil: (k: number) => string
  mine: (id: BiomeId) => string
  /** A live view for the turntables. */
  turnBomb: (id: BombId, lv: Lv, px: number, yaw: number) => ImageData
  turnRelic: (id: RelicId, px: number, yaw: number) => ImageData
  turnFossil: (k: number, px: number, yaw: number) => ImageData
  /** Draws what a blast may dig up, one picture at a time while nothing moves. Returns how to stop. */
  prepare: () => () => void
}

export function pictures(stage: () => Stage): Pictures {
  const cache = new Map<string, string>()
  function still(key: string, px: number, draw: () => ImageData): string {
    let src = cache.get(key)
    if (!src) {
      const c = document.createElement('canvas')
      c.width = c.height = px
      c.getContext('2d')!.putImageData(draw(), 0, 0)
      cache.set(key, (src = c.toDataURL()))
    }
    return src
  }
  const once = (geo: THREE.BufferGeometry, px: number, yaw: number) => {
    const img = stage().photos.shoot(geo, px, yaw)
    geo.dispose()
    return img
  }
  const all: Pictures = {
    bomb: (id, lv) => still(id + lv, 160, () => stage().pixels(id, lv, 160)),
    relic: (id) => still(id, 128, () => stage().photos.shoot(relicGeometry(id), 128)),
    fossil: (k) => still(`fossil${k}`, 128, () => stage().photos.shoot(fossilGeometry(k), 128, 0.5)),
    mine: (id) => still(`mine-${id}`, 192, () => once(diorama(id), 192, 0.7)),
    turnBomb: (id, lv, px, yaw) => stage().pixels(id, lv, px, yaw),
    turnRelic: (id, px, yaw) => stage().photos.shoot(relicGeometry(id), px, yaw),
    turnFossil: (k, px, yaw) => stage().photos.shoot(fossilGeometry(k), px, yaw),
    prepare() {
      const todo = [...(Object.keys(RELICS) as RelicId[]).map((id) => () => all.relic(id)), ...FOSSIL_NAMES.map((_, k) => () => all.fossil(k))]
      let timer = 0
      const next = () => {
        if (!stage().running) todo.pop()?.()
        if (todo.length) timer = window.setTimeout(next, 120)
      }
      timer = window.setTimeout(next, 600)
      return () => clearTimeout(timer)
    },
  }
  return all
}
