// The user's choices on the preview page. Kept apart from the real settings: nothing here touches the app.
export const THEMES = [
  { id: 'sang', name: 'Sáng' },
  { id: 'la', name: 'Lá' },
  { id: 'dao', name: 'Đào' },
  { id: 'oai', name: 'Oải hương' },
  { id: 'dem', name: 'Đêm' },
] as const

const FIRST = { bg: 'silk', palette: 'v3', grid: 'two', key: 'sheet', theme: '', day: 'sang' }
type Picks = typeof FIRST
const KEY = 'clinder:look'

function load(): Picks {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>
    const known = Object.entries(saved).filter(([k, v]) => k in FIRST && typeof v === 'string')
    return { ...FIRST, ...Object.fromEntries(known) }
  } catch {
    return { ...FIRST }
  }
}

export const picks: Picks = $state(load())

export function theme(): string {
  return picks.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dem' : 'sang')
}

export function setTheme(id: string): void {
  picks.theme = id
  if (id !== 'dem') picks.day = id
}

export function savePicks(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(picks))
  } catch {
    // Storage blocked: the choices last until the page closes.
  }
}

export const CHOICES = {
  bg: { name: 'Nền', of: { silk: 'A Lụa', ink: 'B Mực loang' } },
  palette: { name: 'Màu', of: { now: 'A Đang dùng', v3: 'B Mới' } },
  grid: { name: 'Chọn cách học', of: { two: 'A Hai cột', three: 'B Ba cột' } },
  key: { name: 'Đáp án', of: { sheet: 'A Phiếu tô', solid: 'B Khối đặc', mark: 'C Dạ quang' } },
} as const

export function summary(): string {
  return Object.entries(CHOICES)
    .map(([k, c]) => `${c.name}: ${(c.of as Record<string, string>)[picks[k as keyof typeof CHOICES]]}`)
    .join('\n')
}
