// Still pictures of the 3D things, for buttons, cards and Sổ mỏ. Drawn once by the stage and kept as data URLs.
import type * as THREE from 'three'
import type { BiomeId } from '../../core/dig/biomes'
import type { BombId, Lv } from '../../core/dig/bombs'
import type { RelicId } from '../../core/dig/relics'
import { diorama } from './gl/diorama'
import { fossilGeometry, relicGeometry } from './gl/relicModels'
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
    const img = stage().photo(geo, px, yaw)
    geo.dispose()
    return img
  }
  return {
    bomb: (id, lv) => still(id + lv, 160, () => stage().pixels(id, lv, 160)),
    relic: (id) => still(id, 128, () => stage().photo(relicGeometry(id), 128)),
    fossil: (k) => still(`fossil${k}`, 128, () => stage().photo(fossilGeometry(k), 128, 0.5)),
    mine: (id) => still(`mine-${id}`, 192, () => once(diorama(id), 192, 0.7)),
    turnBomb: (id, lv, px, yaw) => stage().pixels(id, lv, px, yaw),
    turnRelic: (id, px, yaw) => stage().photo(relicGeometry(id), px, yaw),
    turnFossil: (k, px, yaw) => stage().photo(fossilGeometry(k), px, yaw),
  }
}
