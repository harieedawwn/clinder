// The six mines (spec §8): each is a terrain mix, one twist and, on screen, its own colours and props.
import { CORE, DIRT, GRAVEL, HOT, ICE, METAL, SAND, STONE } from './terrain'

export const BIOME_IDS = ['doico', 'samac', 'bang', 'lua', 'co', 'nam'] as const
export type BiomeId = (typeof BIOME_IDS)[number]

export interface Biome {
  id: BiomeId
  name: string
  /** The twist, said in one line. */
  twist: string
  /** Terrain at ring distance `r`; `patch` is smooth noise in [-1, 1]. */
  ground: (r: number, patch: number) => number
}

const rings = (near: number, second: number, third: number) => (r: number): number =>
  r < 3.6 ? near : r < 6.4 ? second : r < 10.5 ? third : r < 16 ? METAL : CORE

const meadow = (r: number, patch: number): number => {
  if (r >= 6.4 && r < 14 && patch > 0.3) return ICE
  return rings(DIRT, GRAVEL, STONE)(r)
}

export const BIOMES: Record<BiomeId, Biome> = {
  doico: { id: 'doico', name: 'Đồi cỏ', twist: 'Cân bằng, hợp để làm quen.', ground: meadow },
  samac: {
    id: 'samac', name: 'Sa mạc', twist: 'Nổ sát cát thì cát sạt xuống hố. Rương nhiều gấp đôi.',
    ground: (r, patch) => (r >= 3.6 && r < 6.4 ? (patch > 0.15 ? GRAVEL : SAND) : r >= 6.4 && r < 10.5 && patch > 0.35 ? SAND : rings(SAND, SAND, STONE)(r)),
  },
  bang: {
    id: 'bang', name: 'Núi băng', twist: 'Băng làm vụ nổ lan ra. Bom lăn và Bom nảy đi xa gấp đôi.',
    ground: (r, patch) => (r >= 3.6 && r < 14 && patch > (r < 10.5 ? -0.12 : 0.1) ? ICE : rings(DIRT, GRAVEL, STONE)(r)),
  },
  lua: {
    id: 'lua', name: 'Núi lửa', twist: 'Đá nóng vỡ để lại dung nham, lượt sau nổ tiếp. Quặng lửa trả xu gấp đôi.',
    ground: (r, patch) => (r >= 3.6 && r < 12 && patch > 0.05 ? HOT : rings(DIRT, GRAVEL, STONE)(r)),
  },
  co: { id: 'co', name: 'Mỏ cổ', twist: 'Tường cổ rất cứng che những hầm cổ vật.', ground: (r) => rings(DIRT, GRAVEL, STONE)(r) },
  nam: { id: 'nam', name: 'Rừng nấm', twist: 'Nấm phát sáng nảy vụ nổ đi tiếp, rồi mọc lại ở mép hố.', ground: meadow },
}
