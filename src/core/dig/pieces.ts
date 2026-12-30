// Piece shapes, 1–5 cells. Every orientation is its own entry: pieces are not rotated by the player.
export type Offset = [number, number]

export interface Shape {
  id: string
  size: number
  /** Offsets from the top-left corner of the bounding box. */
  cells: Offset[]
}

const parse = (rows: string): Offset[] => {
  const out: Offset[] = []
  rows.split('/').forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && out.push([x, y])))
  return out
}

const normalize = (cells: Offset[]): Offset[] => {
  const mx = Math.min(...cells.map((c) => c[0]))
  const my = Math.min(...cells.map((c) => c[1]))
  return cells.map(([x, y]): Offset => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

/** [family, drawing, include mirrored forms] */
const FAMILIES: [string, string, boolean][] = [
  ['I1', '#', false],
  ['I2', '##', false],
  ['I3', '###', false],
  ['C3', '##/#.', false],
  ['I4', '####', false],
  ['O4', '##/##', false],
  ['L4', '#./#./##', true],
  ['T4', '###/.#.', false],
  ['S4', '.##/##.', true],
  ['I5', '#####', false],
  ['L5', '#../#../###', false],
  ['P5', '##/##/#.', true],
]

function build(): Shape[] {
  const out: Shape[] = []
  for (const [family, rows, mirror] of FAMILIES) {
    const seen = new Set<string>()
    const bases = [normalize(parse(rows))]
    if (mirror) bases.push(normalize(bases[0].map(([x, y]): Offset => [-x, y])))
    let n = 0
    for (let cells of bases) {
      for (let r = 0; r < 4; r++) {
        const k = cells.join(';')
        if (!seen.has(k)) {
          seen.add(k)
          out.push({ id: `${family}-${n++}`, size: cells.length, cells })
        }
        cells = normalize(cells.map(([x, y]): Offset => [-y, x]))
      }
    }
  }
  return out
}

export const SHAPES: readonly Shape[] = build()
export const SHAPE_BY_ID: ReadonlyMap<string, Shape> = new Map(SHAPES.map((s) => [s.id, s]))
export const SIZES = [1, 2, 3, 4, 5] as const
