// Snowy Noel: a sunny Christmas morning on a tile grid, every tile a square with a glyph in it, in Claude's warm beige.
// Three depths of snow: a hazy far ridge with tiny pines, a mid ridge with a few pines, the near drifts. The scene is
// laid out in three columns around the app's glass chat column: the left holds Santa's sleigh above a grazing reindeer,
// the right the sun above a decorated tree, and the middle holds only far, pale things (a valley with a cabin and small
// pines, thinner snowfall), so what sits behind the glass blurs into soft shapes instead of smears. Farther things are paler and cast lighter or no shadows. A LIGHT-window scene.
// Pure string building, the same every time: shapes are drawn from geometry and rasterised onto the grid.

const CELL = 15
const W = 1600
const H = 1000
const COLUMNS = Math.ceil(W / CELL)
const ROWS = Math.ceil(H / CELL)
const GLYPHS = '*+x:;%#*+'
/** The middle, in cells: the app's chat column sits over it behind blurred glass, so only far, pale things go here. */
const AISLE = { from: 32, to: 75 } as const

type Cell = { x: number; y: number; kind: string; body?: boolean }
type Paint = { tile: string; glyph: string; opacity: number }

/** Tile kinds: what each letter paints. Glyphs are tone on tone. */
const KINDS: Record<string, Paint> = {
  G: { tile: '#5e7047', glyph: '#8a9c6e', opacity: 1 }, // pine, shade side
  g: { tile: '#788c5d', glyph: '#a3b488', opacity: 1 }, // pine
  h: { tile: '#93a673', glyph: '#bfcda3', opacity: 1 }, // pine, sunlit edge
  s: { tile: '#fdfcf8', glyph: '#d9d4c6', opacity: 1 }, // snow on branches
  o: { tile: '#d97757', glyph: '#f4c0aa', opacity: 1 }, // clay bauble
  c: { tile: '#b4553a', glyph: '#e39a80', opacity: 1 }, // deep clay bauble
  y: { tile: '#e2b567', glyph: '#f8e2b0', opacity: 1 }, // gold
  l: { tile: '#f3e3c3', glyph: '#fffaf0', opacity: 1 }, // light bulb
  t: { tile: '#8b6446', glyph: '#b48c6c', opacity: 1 }, // trunk
  w: { tile: '#fdfcf8', glyph: '#dedacf', opacity: 1 }, // snow
  W: { tile: '#ece8de', glyph: '#cfc9bb', opacity: 1 }, // snow in shade
  v: { tile: '#f6f3ec', glyph: '#e0dccf', opacity: 0.7 }, // thin snow under the prompt box
  d: { tile: '#a87450', glyph: '#d0a27e', opacity: 1 }, // reindeer coat
  D: { tile: '#6f4e37', glyph: '#9c7a5e', opacity: 1 }, // antler, leg
  e: { tile: '#d8b795', glyph: '#f1dcc4', opacity: 1 }, // reindeer belly, muzzle, tail
  k: { tile: '#3d3929', glyph: '#6f6a58', opacity: 1 }, // nose, hoof
  n: { tile: '#ecc98c', glyph: '#f8e6c2', opacity: 1 }, // sun rim
  N: { tile: '#f4dba6', glyph: '#fdf3dc', opacity: 1 }, // sun core
  b: { tile: '#788c5d', glyph: '#c9d4b0', opacity: 1 }, // gift, olive
  B: { tile: '#fdfcf8', glyph: '#d97757', opacity: 1 }, // ribbon, ivory
  // The mid ridge: the same things a step back, a little paler.
  M: { tile: '#f8f6f0', glyph: '#e3ded2', opacity: 1 }, // mid ridge crest
  mG: { tile: '#8d9a76', glyph: '#aab595', opacity: 1 },
  mg: { tile: '#9ca986', glyph: '#bac4a6', opacity: 1 },
  mh: { tile: '#adb799', glyph: '#c9d0b7', opacity: 1 },
  ms: { tile: '#fbfaf5', glyph: '#e4e0d5', opacity: 1 },
  mt: { tile: '#a88d73', glyph: '#c6ae96', opacity: 1 },
  // The far ridge: hazed into the sky.
  F: { tile: '#f2efe7', glyph: '#e6e1d6', opacity: 1 }, // far ridge crest
  fg: { tile: '#bcc3ab', glyph: '#ced4bf', opacity: 1 },
  fh: { tile: '#c9cfba', glyph: '#d9dece', opacity: 1 },
  fs: { tile: '#f6f4ee', glyph: '#e8e4da', opacity: 1 },
  ft: { tile: '#cdbfad', glyph: '#ddd2c4', opacity: 1 },
  fy: { tile: '#efd6a6', glyph: '#f8ead0', opacity: 1 }, // far cabin window, lit
}

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) >>> 0
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax
  const dy = by - ay
  const along = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - ax - along * dx, py - ay - along * dy)
}

/** The first snow row of a column: drifts climb toward both edges and lie low under the prompt box. */
function groundTop(x: number): number {
  const edge = Math.max(0, 44 - x) * 0.13 + Math.max(0, x - 66) * 0.12
  const height = 2.6 + Math.sin(x / 4.3) * 0.9 + (hash(x, 77) - 0.5) * 1.2 + edge
  return ROWS - Math.round(height)
}

/** Deep snow below the top rows: one run per column, painted with the snow tile pattern. */
function deepSnow(): string {
  let d = ''
  for (let x = 0; x < COLUMNS; x += 1) {
    const from = groundTop(x) + 2
    if (from < ROWS) d += `M${x * CELL} ${from * CELL}h${CELL}v${(ROWS - from) * CELL}h-${CELL}z`
  }
  return `<path d="${d}" fill="url(#snowTile)"/>`
}

function snowCells(): Cell[] {
  const cells: Cell[] = []
  for (let x = 0; x < COLUMNS; x += 1) {
    const top = groundTop(x)
    const middle = x >= AISLE.from && x <= AISLE.to
    for (let y = top; y < Math.min(ROWS, top + 2); y += 1) {
      const pick = hash(x + 3, y + 51)
      const kind = middle ? 'v' : y === top || pick < 0.55 ? 'w' : 'W'
      cells.push({ x, y, kind })
    }
  }
  return cells
}

/** A snowy pine: tiers of widening rows, the sun side lit, the last row of each tier snow. */
function pineCells(cx: number, base: number, tiers: number, tierRows: number, decorate: boolean): Cell[] {
  const cells: Cell[] = []
  const trunkRows = decorate ? 3 : 2
  const crownBottom = base - trunkRows
  const top = crownBottom - tiers * (tierRows - 2) - 2
  for (let t = 0; t < tiers; t += 1) {
    const t0 = top + t * (tierRows - 2)
    for (let r = 0; r < tierRows; r += 1) {
      const y = t0 + r
      if (y > crownBottom) break
      const half = Math.floor(0.5 + r * 0.75 + t * 1.3)
      for (let x = cx - half; x <= cx + half; x += 1) {
        const pick = hash(x * 3 + 7, y * 5 + 11)
        const lastRow = r === tierRows - 1 || y === crownBottom
        let kind = x < cx - 1 ? 'G' : x > cx + half - 2 ? 'h' : 'g'
        if (lastRow && pick < 0.8) kind = 's'
        else if (r === 0 && t > 0 && pick < 0.35) kind = 's'
        else if (decorate && !lastRow) {
          if (pick < 0.05) kind = 'o'
          else if (pick < 0.08) kind = 'c'
          else if (pick < 0.11) kind = 'y'
          else if (pick < 0.16) kind = 'l'
        }
        cells.push({ x, y, kind, body: true })
      }
    }
  }
  for (let y = crownBottom + 1; y <= base; y += 1) {
    for (let x = cx - 1; x <= cx + 1; x += 1) cells.push({ x, y, kind: 't', body: true })
  }
  if (decorate) {
    // A star: a plus of gold with a clay heart, sitting on the tip.
    const sy = top - 2
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, -2]] as const) {
      cells.push({ x: cx + dx, y: sy + dy, kind: dx === 0 && dy === 0 ? 'o' : 'y', body: true })
    }
  }
  return cells
}

function giftCells(x0: number, y0: number, w: number, h: number, box: string, ribbon: string): Cell[] {
  const cells: Cell[] = []
  const mid = x0 + Math.floor(w / 2)
  for (let y = y0; y < y0 + h; y += 1) {
    for (let x = x0; x < x0 + w; x += 1) cells.push({ x, y, kind: x === mid || y === y0 ? ribbon : box, body: true })
  }
  cells.push({ x: mid - 1, y: y0 - 1, kind: ribbon, body: true }, { x: mid + 1, y: y0 - 1, kind: ribbon, body: true })
  return cells
}

/** The decorated tree and its gifts: the right side of the scene. */
function treeCells(): Cell[] {
  const cx = COLUMNS - 17
  const base = groundTop(cx)
  return [
    ...pineCells(cx, base, 3, 9, true),
    ...giftCells(cx - 9, base - 2, 5, 3, 'o', 'B'),
    ...giftCells(cx + 4, base - 1, 4, 2, 'b', 'B'),
    ...giftCells(cx - 3, base, 3, 2, 'y', 'c'),
  ]
}

/** A ridge line behind the near drifts. */
function ridgeTop(x: number, base: number, amp: number, seed: number): number {
  return Math.round(base - Math.sin(x / 11 + seed) * amp - Math.sin(x / 4.7 + seed * 3) * amp * 0.35 - (hash(x, seed * 13) - 0.5) * 0.8)
}

/** A ridge: one crest row of tiles, and below it a fill of the ridge's tile pattern. */
function ridge(top: (x: number) => number, crest: string, tile: string): { cells: Cell[]; fill: string } {
  const cells: Cell[] = []
  let d = ''
  for (let x = 0; x < COLUMNS; x += 1) {
    const y = top(x)
    cells.push({ x, y, kind: crest })
    d += `M${x * CELL} ${(y + 1) * CELL}h${CELL}v${(ROWS - y - 1) * CELL}h-${CELL}z`
  }
  return { cells, fill: `<path d="${d}" fill="url(#${tile})"/>` }
}

/** A small far pine: a plain cone, snow on every other row. */
function tinyPine(cx: number, base: number, rows: number): Cell[] {
  const cells: Cell[] = []
  const top = base - rows - 1
  for (let r = 0; r < rows; r += 1) {
    const half = Math.floor((r + 1) * 0.45)
    for (let x = cx - half; x <= cx + half; x += 1) {
      const kind = r % 2 === 1 && hash(x, top + r) < 0.7 ? 'fs' : x > cx ? 'fh' : 'fg'
      cells.push({ x, y: top + r, kind })
    }
  }
  cells.push({ x: cx, y: base - 1, kind: 'ft' })
  return cells
}

/** A far cabin in the valley: snowed roof, a chimney, two lit windows. */
const CABIN = ['......T..', '..SSSSTS.', '.SSSSSSSS', 'SSSSSSSSSS', '.TTYTTYTT.', '.TTTTTTTT.']

function cabinCells(cx: number, base: number): Cell[] {
  const kinds: Record<string, string> = { S: 'fs', T: 'ft', Y: 'fy' }
  return art(CABIN, cx - 5, base - CABIN.length).map(c => ({ ...c, kind: kinds[c.kind] ?? c.kind }))
}

/** Cells repainted with another palette: the same pine a step farther back. */
function recolor(cells: Cell[], prefix: string): Cell[] {
  return cells.map(c => ({ ...c, kind: `${prefix}${c.kind === 'G' ? 'G' : c.kind === 'h' ? 'h' : c.kind === 't' ? 't' : c.kind === 's' ? 's' : 'g'}` }))
}

/**
 * A reindeer side-on, facing left, in its own frame (origin mid-body). `head` is where its head is in this pose:
 * up and watchful, mid, or down in the snow.
 */
function reindeerCells(head: readonly [number, number], part: 'body' | 'head'): Cell[] {
  const [hx, hy] = head
  const cells: Cell[] = []
  const keep = part === 'body'
  for (let y = -12; y <= 7; y += 1) {
    for (let x = -12; x <= 8; x += 1) {
      const body = (x / 5.6) ** 2 + (y / 2.5) ** 2
      if (body <= 1) {
        if (keep) cells.push({ x, y, kind: y >= 1 && hash(x + 4, y) < 0.7 ? 'e' : 'd', body: true })
        continue
      }
      if ((x === -4 || x === -2 || x === 2 || x === 4) && y >= 2 && y <= 6) {
        if (keep) cells.push({ x, y, kind: y === 6 ? 'k' : 'D', body: true })
        continue
      }
      if (x === 6 && y === -2) {
        if (keep) cells.push({ x, y, kind: 'e', body: true })
        continue
      }
      if (keep) continue
      if (distanceToSegment(x, y, -4, -1, hx + 1, hy) <= 0.9) {
        cells.push({ x, y, kind: 'd', body: true })
        continue
      }
      const skull = ((x - hx) / 1.7) ** 2 + ((y - hy) / 1.05) ** 2
      if (skull <= 1) {
        cells.push({ x, y, kind: x < hx - 0.5 ? 'e' : 'd', body: true })
        continue
      }
      if (x === Math.round(hx - 2) && y === Math.round(hy)) {
        cells.push({ x, y, kind: 'k', body: true })
        continue
      }
      // Antlers rise back from the crown, each with one tine.
      const crownX = hx + 0.5
      const crownY = hy - 1
      const antler =
        distanceToSegment(x, y, crownX, crownY, crownX + 2.5, crownY - 3.5) <= 0.55 ||
        distanceToSegment(x, y, crownX + 1.3, crownY - 1.8, crownX - 0.5, crownY - 3.2) <= 0.5 ||
        distanceToSegment(x, y, crownX + 2.5, crownY - 3.5, crownX + 4, crownY - 4) <= 0.5
      if (antler) cells.push({ x, y, kind: 'D', body: true })
    }
  }
  return cells
}

/** Cells from rows of letters, '.' empty, the top left letter at (x0, y0). */
function art(rows: readonly string[], x0: number, y0: number): Cell[] {
  const cells: Cell[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const kind = row[x]
      if (kind !== undefined && kind !== '.') cells.push({ x: x0 + x, y: y0 + y, kind })
    }
  })
  return cells
}

/** Later cells win where two land on the same tile. */
function merge(...lists: Cell[][]): Cell[] {
  const at = new Map<string, Cell>()
  for (const list of lists) for (const c of list) at.set(`${c.x},${c.y}`, c)
  return [...at.values()]
}

/** Santa in his sleigh, facing right: hat and pompom, beard, a sack behind him, gold runners. */
const SLEIGH = [
  '....woo.......',
  '...ooooo......',
  '...wwwww......',
  '.y..eeke......',
  'ttt.wwwe.....c',
  'tttoowwoo...cc',
  'yyyyyyyyyyyyyc',
  '.cccccccccccc.',
  '..cccccccccc.y',
  '.yyyyyyyyyyyy.',
]

/** A flying reindeer, facing right; N is its nose. Its legs come in two strides. */
const FLYER = [
  '........D.D.',
  '.........DD.',
  '.........dddN',
  '.e......dd..',
  '.dddddddd...',
  '..eeeeeed...',
]
const STRIDES = [
  ['.D......D...', 'k........k..'],
  ['..D....D....', '...k....k...'],
]

/** The team in its own frame: the sleigh, two reindeer pulling ahead and a little higher, a gold trace between them. */
const TEAM = [
  { x: 17, y: 1, nose: 'k' },
  { x: 31, y: -1, nose: 'c' },
]

function teamBody(): Cell[] {
  const trace: Cell[] = []
  for (let x = 14; x <= 39; x += 1) trace.push({ x, y: Math.round(6 - ((x - 14) / 25) * 3), kind: 'y' })
  const flyers = TEAM.map(f => art(FLYER.map(row => row.replace('N', f.nose)), f.x, f.y))
  return merge(trace, art(SLEIGH, 0, 2), ...flyers)
}

function teamLegs(stride: number): Cell[] {
  return TEAM.flatMap((f, i) => art(STRIDES[(stride + i) % 2] ?? [], f.x, f.y + FLYER.length))
}

/** The sun in the top right corner: a ragged disc of pale tiles. */
function sunCells(): Cell[] {
  const cells: Cell[] = []
  const cx = COLUMNS - 13
  const cy = 9
  for (let y = cy - 5; y <= cy + 5; y += 1) {
    for (let x = cx - 5; x <= cx + 5; x += 1) {
      const d = Math.hypot(x - cx, y - cy)
      if (d > 5 || (d > 4.4 && hash(x, y) < 0.4)) continue
      cells.push({ x, y, kind: d < 3 ? 'N' : 'n' })
    }
  }
  return cells
}

function glyphAt(x: number, y: number): string {
  return GLYPHS[Math.floor(hash(x + 7, y + 3) * GLYPHS.length)] ?? '*'
}

/** Tiles of one kind in a single path; glyphs in one text per row with a per-glyph x list. */
function mosaic(cells: Cell[]): string {
  const byKind = new Map<string, Cell[]>()
  for (const cell of cells) {
    const list = byKind.get(cell.kind) ?? []
    list.push(cell)
    byKind.set(cell.kind, list)
  }
  let out = ''
  for (const [kind, list] of byKind) {
    const paint = KINDS[kind]
    if (paint === undefined) continue
    // Each tile is a zero-length stroke with square caps: a square of the stroke's width around the cell's centre.
    const path = list.map(c => `M${c.x * CELL + 7} ${c.y * CELL + 7}h0`).join('')
    let group = `<path d="${path}" stroke="${paint.tile}" stroke-width="${CELL - 2}" stroke-linecap="square"/>`
    const rows = new Map<number, Cell[]>()
    for (const c of list) {
      const row = rows.get(c.y) ?? []
      row.push(c)
      rows.set(c.y, row)
    }
    for (const [y, row] of rows) {
      group += `<text x="${row.map(c => c.x * CELL + CELL / 2).join(' ')}" y="${y * CELL + 11}" fill="${paint.glyph}">${row.map(c => glyphAt(c.x, y)).join('')}</text>`
    }
    out += paint.opacity === 1 ? group : `<g opacity="${paint.opacity}">${group}</g>`
  }
  return out
}

/** A flat silhouette of the cells. */
function silhouette(cells: Cell[], fill: string, opacity: number): string {
  const d = cells.map(c => `M${c.x * CELL + 7} ${c.y * CELL + 7}h0`).join('')
  return `<path d="${d}" stroke="${fill}" stroke-width="${CELL}" stroke-linecap="square" opacity="${opacity}"/>`
}

/** The sun is up and right, so a shadow falls one cell left and down. */
function shadowed(cells: Cell[], opacity: number): string {
  return `<g transform="translate(${-CELL} ${CELL})">${silhouette(cells.filter(c => c.body === true), '#8a7a5c', opacity)}</g>${mosaic(cells)}`
}

/** Cells moved by whole tiles. */
function shift(cells: Cell[], dx: number, dy: number): Cell[] {
  return cells.map(c => ({ ...c, x: c.x + dx, y: c.y + dy }))
}

/** Cells mirrored left to right about x = 0. */
function mirror(cells: Cell[]): Cell[] {
  return cells.map(c => ({ ...c, x: -c.x }))
}

/** A veil that comes and goes over some of the cells: twinkling bulbs, glinting snow. */
function twinkle(cells: Cell[], share: number, color: string, peak: number): string {
  let out = ''
  for (const c of cells) {
    const pick = hash(c.x + 61, c.y + 13)
    if (pick > share) continue
    out += `<rect class="dim" style="--peak:${peak};animation-duration:${4 + Math.floor((pick / share) * 6)}s;animation-delay:-${Math.floor(hash(c.x, c.y + 5) * 9)}s" x="${c.x * CELL + 1}" y="${c.y * CELL + 1}" width="${CELL - 2}" height="${CELL - 2}" fill="${color}"/>`
  }
  return out
}

function sparkle(x: number, y: number, size: number, delay: number, seconds: number): string {
  return `<circle class="star" style="animation-delay:-${delay}s;animation-duration:${seconds}s" cx="${x}" cy="${y}" r="${size}" fill="#e2b567"/>`
}

/** One sheet of glyph snow over a full screen height, drawn twice so the fall loops seamlessly. */
function snowfall(id: string, count: number, size: number, fill: string, fall: string, sway: string, seed: number): string {
  const flakes: string[] = []
  for (let i = 0; i < count; i += 1) {
    const x = Math.round(hash(i, seed) * W)
    const y = Math.round(hash(seed, i) * H)
    flakes.push(`<text x="${x}" y="${y}">${hash(i + seed, 9) < 0.6 ? '*' : '+'}</text>`)
  }
  return `<g class="${sway}"><g class="${fall}"><g id="${id}" class="flake" style="font-size:${size}px" fill="${fill}">${flakes.join('')}</g><use href="#${id}" y="-${H}"/></g></g>`
}

/** The reindeer's grazing cycle: head up, lowering, down in the snow, rising. */
const GRAZE: readonly (readonly [number, number])[] = [
  [-7, -6],
  [-8, -3],
  [-8, 2],
  [-8, -3],
]

/** Where the sleigh drifts: a slow loop in the left column, never into the aisle, in cells. */
const FLIGHT = { from: [2, 7], to: [6, 4], seconds: 26 } as const

export function buildScene(): string {
  const deerX = 18
  const deerY = groundTop(deerX) - 6
  const tree = treeCells()
  const snow = snowCells()

  const farTop = (x: number): number => ridgeTop(x, ROWS - 17, 2.2, 1)
  const midTop = (x: number): number => ridgeTop(x, ROWS - 11, 1.6, 4)
  const far = ridge(farTop, 'F', 'farTile')
  const mid = ridge(midTop, 'M', 'midTile')
  const farPines = [[3, 5], [12, 6], [28, 5], [40, 5], [46, 6], [61, 5], [67, 6], [79, 6], [102, 5]].flatMap(([x = 0, rows = 5]) => tinyPine(x, farTop(x) + 1, rows))
  const cabin = cabinCells(54, farTop(54) + 1)
  const midPines = [6, 104].flatMap(x => recolor(pineCells(x, midTop(x) + 1, 2, 6, false), 'm'))

  const [fx, fy] = FLIGHT.from
  const [tx, ty] = FLIGHT.to
  const style = `
text{font:800 ${CELL - 4}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-anchor:middle}
.pose{opacity:0;animation:turn 18s linear infinite}
.stride{opacity:0;animation:flap .9s steps(1) infinite}
.star{animation:twinkle 9s ease-in-out infinite}
.dim{opacity:0;animation:dim 6s ease-in-out infinite alternate}
.glow{animation:breathe 14s ease-in-out infinite alternate}
.fallA{animation:fall 60s linear infinite}.fallB{animation:fall 95s linear infinite}
.swayA{animation:sway 11s ease-in-out infinite alternate}.swayB{animation:sway 15s ease-in-out infinite alternate-reverse}
.sleighX{animation:sleighX ${FLIGHT.seconds}s ease-in-out infinite alternate}
.bob{animation:bob 2.6s ease-in-out infinite alternate}
@keyframes turn{0%{opacity:0}1.5%{opacity:1}25%{opacity:1}26.5%{opacity:0}100%{opacity:0}}
@keyframes flap{0%{opacity:1}50%{opacity:0}}
@keyframes twinkle{0%,100%{opacity:0}50%{opacity:.9}}
@keyframes dim{from{opacity:0}to{opacity:var(--peak)}}
@keyframes breathe{from{opacity:.55}to{opacity:1}}
@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${H}px)}}
@keyframes sway{from{transform:translateX(-12px)}to{transform:translateX(12px)}}
@keyframes sleighX{from{transform:translate(${fx * CELL}px,${fy * CELL}px)}to{transform:translate(${tx * CELL}px,${ty * CELL}px)}}
@keyframes bob{from{transform:translateY(0)}to{transform:translateY(-9px)}}
.sleighX{transform:translate(${fx * CELL}px,${fy * CELL}px)}.pose:first-child,.stride:first-child{opacity:1}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}`

  const defs = `
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f4ec"/><stop offset="0.6" stop-color="#f3efe5"/><stop offset="1" stop-color="#efeae0"/></linearGradient>
<radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f0d9a8" stop-opacity="0.75"/><stop offset="0.3" stop-color="#f0d9a8" stop-opacity="0.4"/><stop offset="0.65" stop-color="#f0d9a8" stop-opacity="0.12"/><stop offset="1" stop-color="#f0d9a8" stop-opacity="0"/></radialGradient>
<pattern id="grid" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><path d="M0 0.5h${CELL}M0.5 0v${CELL}" stroke="#b8ad94" stroke-opacity="0.12" fill="none"/></pattern>
<linearGradient id="edges" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="0.22" stop-color="#fff" stop-opacity="0"/><stop offset="0.78" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f4ec" stop-opacity="0"/><stop offset="1" stop-color="#f7f4ec" stop-opacity="0.55"/></linearGradient>
<pattern id="snowTile" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="${CELL - 2}" height="${CELL - 2}" fill="#f6f3ec" stroke="#fff" stroke-opacity="0.3"/><text x="${CELL / 2}" y="11" fill="#ddd8cb">+</text></pattern>
<pattern id="midTile" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="${CELL - 2}" height="${CELL - 2}" fill="#f3f0e8"/><text x="${CELL / 2}" y="11" fill="#e2ddd1">:</text></pattern>
<pattern id="farTile" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="${CELL - 2}" height="${CELL - 2}" fill="#efebe3"/><text x="${CELL / 2}" y="11" fill="#e5e0d5">.</text></pattern>
<mask id="sides" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#edges)"/></mask>
<linearGradient id="open" x1="0" y1="0" x2="1" y2="0"><stop offset="${(AISLE.from - 4) / COLUMNS}" stop-color="#fff"/><stop offset="${(AISLE.from + 2) / COLUMNS}" stop-color="#fff" stop-opacity="0.4"/><stop offset="${(AISLE.to - 2) / COLUMNS}" stop-color="#fff" stop-opacity="0.4"/><stop offset="${(AISLE.to + 4) / COLUMNS}" stop-color="#fff"/></linearGradient>
<mask id="aisle" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#open)"/></mask>`

  // The grazing reindeer, mirrored to face into the scene.
  const place = (cells: Cell[]): Cell[] => shift(mirror(cells), deerX, deerY)
  const deer = shadowed(place(reindeerCells([0, 0], 'body')), 0.22) + `<g>${GRAZE.map((head, i) => `<g class="pose" style="animation-delay:-${(18 * (4 - i)) / 4}s">${shadowed(place(reindeerCells(head, 'head')), 0.22)}</g>`).join('')}</g>`

  // The sleigh is far up in the sky: drawn smaller, no shadow on the snow, facing into the scene.
  const legs = [0, 1].map(i => `<g class="stride" style="animation-delay:-${i * 0.45}s">${mosaic(teamLegs(i))}</g>`).join('')
  const sleigh = `<g class="sleighX"><g class="bob"><g transform="scale(0.6)">${mosaic(teamBody())}<g>${legs}</g></g></g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" font-family="monospace"><style>${style}</style><defs>${defs}</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#grid)" mask="url(#sides)"/>
<g class="glow"><ellipse cx="${W - 13 * CELL}" cy="${9 * CELL}" rx="520" ry="420" fill="url(#sun)"/></g>
${mosaic(sunCells())}${twinkle(sunCells(), 0.12, '#fffaf0', 0.6)}
<g mask="url(#aisle)">${snowfall('far', 46, 11, '#b9b09c', 'fallB', 'swayB', 17)}</g>
${far.fill}${mosaic(far.cells)}${mosaic(farPines)}${mosaic(cabin)}${twinkle(cabin.filter(c => c.kind === 'fy'), 1, '#fffaf0', 0.7)}
<rect y="${(ROWS - 24) * CELL}" width="${W}" height="${12 * CELL}" fill="url(#haze)"/>
${mid.fill}${mosaic(mid.cells)}${shadowed(midPines, 0.1)}
${deepSnow()}${mosaic(snow)}${twinkle(snow.filter(c => c.kind !== 'v'), 0.05, '#e2b567', 0.45)}
${deer}
${shadowed(tree, 0.22)}${twinkle(tree.filter(c => c.kind === 'l' || c.kind === 'y'), 0.7, '#fffaf0', 0.75)}
${sleigh}
${sparkle(1420, 330, 2.2, 2.2, 8)}${sparkle(300, 210, 2, 3.6, 9)}${sparkle(1540, 470, 2, 6.1, 11)}${sparkle(1250, 120, 1.8, 0.7, 7)}${sparkle(90, 120, 1.8, 7.5, 9)}${sparkle(420, 380, 2, 1.9, 8)}
<g mask="url(#aisle)">${snowfall('near', 30, 16, '#a99f88', 'fallA', 'swayA', 41)}</g>
</svg>`
}
