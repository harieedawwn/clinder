// The 24 cổ vật (spec §8): passive rules dug out of chests, at most six held. One entry each; behaviour is in `perk`
// except for the few things that happen once, when the relic is picked up.
import type { BiomeId } from './biomes'
import type { Perk } from './perks'

export const RELIC_IDS = [
  'ngoikep', 'machngam', 'bando', 'namcham', 'thuocuot', 'loilanh', 'buatho', 'sotay', 'kinhlup', 'huvang', 'cauvong', 'khuonduc',
  'daychay', 'catlun', 'dalua', 'toong', 'laban', 'namsang', 'dongho', 'mubaoho', 'manhsao', 'xenggay', 'guong', 'hatgiong',
] as const
export type RelicId = (typeof RELIC_IDS)[number]

export const MAX_RELICS = 6

export interface Relic {
  id: RelicId
  name: string
  about: string
  perk: Perk
  /** Only offered in these mines. */
  only?: readonly BiomeId[]
}

const list: Relic[] = [
  { id: 'ngoikep', name: 'Ngòi kép', about: 'Bom nổ thêm lần nữa với nửa sức.', perk: { echo: true } },
  { id: 'machngam', name: 'Mạch ngầm', about: 'Mỗi hàng ăn được làm nứt đất đá sát hàng đó.', perk: { seep: true } },
  { id: 'bando', name: 'Bản đồ cũ', about: 'Thấy trước rương và đồ chôn trong mỏ.', perk: { reveal: true } },
  { id: 'namcham', name: 'Đá nam châm', about: 'Xu nhiều hơn 10%.', perk: { coins: 1.1 } },
  { id: 'thuocuot', name: 'Thuốc súng ướt', about: 'Bom hẹn giờ chờ ngắn hơn một lượt và mạnh gấp 2,5.', perk: { timerCut: 1, timedPower: 2.5 } },
  { id: 'loilanh', name: 'Lõi lạnh', about: 'Băng dẫn nổ: bom nằm sát ô băng bị nổ sẽ nổ theo.', perk: { coldChain: true } },
  { id: 'buatho', name: 'Búa thợ', about: 'Cú nổ đầu tiên lên kim loại mạnh gấp đôi.', perk: { hammer: true } },
  { id: 'sotay', name: 'Sổ tay', about: 'Câu sai quay lại sớm hơn, sau đó trả lời đúng được 20 xu.', perk: { notebook: true } },
  { id: 'kinhlup', name: 'Kính lúp', about: 'Khi ngắm bom, thấy trước số xu trong vùng nổ.', perk: { loupe: true } },
  { id: 'huvang', name: 'Hũ vàng', about: 'Mỗi lượt trả lời được lãi 10% số xu đang giữ.', perk: { interest: true } },
  { id: 'cauvong', name: 'Cầu vồng', about: 'Hàng từ 3 ô cùng một màu cho gấp đôi năng lượng.', perk: { rainbow: true } },
  { id: 'khuonduc', name: 'Khuôn đúc', about: 'Cứ miếng thứ năm là miếng một ô.', perk: { mold: true } },
  { id: 'daychay', name: 'Dây cháy chậm', about: 'Chuỗi nổ được tính thêm một mắt.', perk: { links: 1 } },
  { id: 'catlun', name: 'Cát lún', about: 'Đất và cát mềm đi một lớp.', perk: { soften: true } },
  { id: 'dalua', name: 'Đá lửa', about: 'Mỏ mọc thêm một nửa số mạch quặng.', perk: {} },
  { id: 'toong', name: 'Tổ ong', about: 'Ba quả bom đặt chụm vào nhau nổ thành một quả bậc cao hơn.', perk: { honeycomb: true } },
  { id: 'laban', name: 'La bàn', about: 'Tên lửa tự tìm đến rương gần nhất.', perk: { homing: true } },
  { id: 'namsang', name: 'Nấm phát sáng', about: 'Bom nảy và cú nảy từ nấm mạnh thêm 1.', perk: { bounceUp: true } },
  { id: 'dongho', name: 'Đồng hồ cát', about: 'Mỗi lượt trả lời có thêm một câu mà không tốn năng lượng.', perk: { questions: 1 } },
  { id: 'mubaoho', name: 'Mũ bảo hộ', about: 'Thêm một lượt cứu.', perk: { rescues: 1 } },
  { id: 'manhsao', name: 'Mảnh sao', about: 'Bom bậc 5 được mời sớm hơn một bậc.', perk: { star: true } },
  { id: 'xenggay', name: 'Xẻng gãy', about: 'Khi không miếng nào đặt được, khay thêm một miếng một ô.', perk: { shovel: true } },
  { id: 'guong', name: 'Gương', about: 'Nhân bản sao chép hai lần.', perk: { twin: true } },
  { id: 'hatgiong', name: 'Hạt giống', about: 'Đất đá bị phá đôi khi nảy ra xu.', perk: { seeds: true } },
]

export const RELICS = Object.fromEntries(list.map((r) => [r.id, r])) as Record<RelicId, Relic>

/** What can still be found here. */
export const relicPool = (biome: BiomeId, held: readonly RelicId[]): RelicId[] =>
  held.length >= MAX_RELICS ? [] : RELIC_IDS.filter((id) => !held.includes(id) && (RELICS[id].only?.includes(biome) ?? true))
