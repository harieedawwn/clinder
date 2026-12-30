// The eight lối chơi (spec §8): one is picked at the start of a run and holds for all of it.
import type { Perk } from './perks'

export const STYLE_IDS = ['thomo', 'phaothu', 'kientruc', 'giakim', 'keliu', 'thukho', 'hocgia', 'thosan'] as const
export type StyleId = (typeof STYLE_IDS)[number]

export interface Style {
  id: StyleId
  name: string
  about: string
  perk: Perk
}

export const STYLES: Record<StyleId, Style> = {
  thomo: { id: 'thomo', name: 'Thợ mỏ', about: 'Quặng trả thêm một nửa số xu.', perk: { oreCoins: 1.5 } },
  phaothu: { id: 'phaothu', name: 'Pháo thủ', about: 'Đúng 2 câu liền thì bom mời tăng một bậc. Câu hỏi đến thưa hơn một chút.', perk: { streakTier: true, cap: 0.8 } },
  kientruc: { id: 'kientruc', name: 'Kiến trúc sư', about: 'Hàng từ 5 ô trở lên cho gấp đôi năng lượng.', perk: { longLines: true, cap: 1.1 } },
  giakim: { id: 'giakim', name: 'Nhà giả kim', about: 'Mọi thứ trong Xưởng rẻ hơn 30%.', perk: { shop: 0.7 } },
  keliu: { id: 'keliu', name: 'Kẻ liều', about: 'Mọi khoản xu gấp đôi, nhưng chỉ có một lượt cứu.', perk: { coins: 2, oneRescue: true } },
  thukho: { id: 'thukho', name: 'Thủ kho', about: 'Mang được thêm một quả bom.', perk: { slots: 1 } },
  hocgia: { id: 'hocgia', name: 'Học giả', about: 'Cứ đúng 3 câu liền thì được chọn thêm một quả bom.', perk: { extraPick: true } },
  thosan: { id: 'thosan', name: 'Thợ săn', about: 'Rương trong mỏ nhiều gấp đôi.', perk: { chests: 2 } },
}
