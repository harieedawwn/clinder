// Piece set (docs/spec/games.md §3.1). Each orientation is its own entry: there is no rotation by default.
export type Cell = [number, number]

export interface PieceDef {
  /** Unique id of this orientation, e.g. "L3-90". */
  id: string
  /** Family, used for weights: "I1", "O2", "L3"... */
  kind: string
  cells: Cell[]
  /** Hard pieces grow in share from stage 3. */
  hard: boolean
  /** Base deal weight of this orientation (family weight split over its orientations). */
  weight: number
}

function parse(rows: string): Cell[] {
  const out: Cell[] = []
  rows.split('/').forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && out.push([x, y])))
  return out
}

export function normalize(cells: Cell[]): Cell[] {
  const mx = Math.min(...cells.map((c) => c[0]))
  const my = Math.min(...cells.map((c) => c[1]))
  return cells.map(([x, y]): Cell => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

/** Rotate 90° clockwise and normalise. */
export function rotate(cells: Cell[]): Cell[] {
  return normalize(cells.map(([x, y]): Cell => [-y, x]))
}

const key = (cells: Cell[]) => cells.map((c) => c.join(',')).join(';')

/** family: shape, weight, hard, whether mirrored variants count (L/J, S/Z). */
const FAMILIES: [string, string, number, boolean, boolean][] = [
  ['I1', '#', 4, false, false],
  ['I2', '##', 6, false, false],
  ['I3', '###', 6, false, false],
  ['I4', '####', 5, false, false],
  ['I5', '#####', 3, true, false],
  ['O2', '##/##', 6, false, false],
  ['O3', '###/###/###', 2, true, false],
  ['L2', '#./#./##', 6, false, true],
  ['L3', '#../#../###', 3, true, false],
  ['T', '###/.#.', 4, false, false],
  ['S', '.##/##.', 3, false, true],
  ['C', '##/#.', 5, false, false],
]

function build(): PieceDef[] {
  const out: PieceDef[] = []
  for (const [kind, rows, weight, hard, mirror] of FAMILIES) {
    const seen = new Map<string, Cell[]>()
    const bases = [normalize(parse(rows))]
    if (mirror) bases.push(normalize(bases[0].map(([x, y]): Cell => [-x, y])))
    for (const base of bases) {
      let c = base
      for (let r = 0; r < 4; r++) {
        if (!seen.has(key(c))) seen.set(key(c), c)
        c = rotate(c)
      }
    }
    const list = [...seen.values()]
    list.forEach((cells, i) => out.push({ id: `${kind}-${i}`, kind, cells, hard, weight: weight / list.length }))
  }
  return out
}

export const PIECES: PieceDef[] = build()
export const PIECE_BY_ID = new Map(PIECES.map((p) => [p.id, p]))

export function size(cells: Cell[]): [number, number] {
  return [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1]
}
