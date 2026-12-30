export const MODES = [
  { id: 'practice', name: 'Luyện tập' },
  { id: 'test', name: 'Làm bài' },
  { id: 'cards', name: 'Ôn thẻ' },
  { id: 'skim', name: 'Lướt đề' },
  { id: 'dig', name: 'Xếp khối' },
  { id: 'print', name: 'In đề' },
] as const
export type ModeId = (typeof MODES)[number]['id']
