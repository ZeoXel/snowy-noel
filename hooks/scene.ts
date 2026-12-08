// Snowy Noel: a sunny Christmas morning on a tile grid, every tile a square with a glyph in it, in Claude's warm beige.
// A decorated tree stands at the left edge, a reindeer grazes in the snow on the right under two pines, a small bird
// flies back and forth near the sidebar's edge, glyph snow drifts down. A LIGHT-window scene.
// Pure string building, the same every time: shapes are drawn from geometry and rasterised onto the grid.

const CELL = 15
const W = 1600
const H = 1000
const COLUMNS = Math.ceil(W / CELL)
const ROWS = Math.ceil(H / CELL)
const GLYPHS = '*+x:;%#*+'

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
  k: { tile: '#3d3929', glyph: '#6f6a58', opacity: 1 }, // bird, nose, hoof
  r: { tile: '#d97757', glyph: '#f4c0aa', opacity: 1 }, // bird breast
  n: { tile: '#ecc98c', glyph: '#f8e6c2', opacity: 1 }, // sun rim
  N: { tile: '#f4dba6', glyph: '#fdf3dc', opacity: 1 }, // sun core
  b: { tile: '#788c5d', glyph: '#c9d4b0', opacity: 1 }, // gift, olive
  B: { tile: '#fdfcf8', glyph: '#d97757', opacity: 1 }, // ribbon, ivory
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
    const middle = x > 40 && x < 70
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
          if (pick < 0.07) kind = 'o'
          else if (pick < 0.11) kind = 'c'
          else if (pick < 0.15) kind = 'y'
          else if (pick < 0.21) kind = 'l'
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

/** The tree and its gifts: the left edge of the scene. */
function treeCells(): Cell[] {
  const cx = 15
  const base = groundTop(cx)
  return [
    ...pineCells(cx, base, 4, 10, true),
    ...giftCells(cx - 8, base - 3, 5, 3, 'o', 'B'),
    ...giftCells(cx + 3, base - 2, 4, 2, 'b', 'B'),
    ...giftCells(cx - 3, base - 1, 3, 2, 'y', 'c'),
  ]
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

/** A small bird side-on, facing right, wings up or down. */
function birdCells(wingsUp: boolean): Cell[] {
  const cells: Cell[] = []
  for (let y = -4; y <= 3; y += 1) {
    for (let x = -5; x <= 5; x += 1) {
      const body = (x / 2.8) ** 2 + (y / 1.3) ** 2
      if (body <= 1) {
        cells.push({ x, y, kind: x >= 0 && y >= 0 ? 'r' : 'k', body: true })
        continue
      }
      if (x === 3 && y === -1) cells.push({ x, y, kind: 'k', body: true })
      else if (x === 4 && y === -1) cells.push({ x, y, kind: 'y', body: true })
      else if ((x === -3 || x === -4) && y === -1) cells.push({ x, y, kind: 'k', body: true })
      else if (wingsUp && x >= -1 && x <= 0 && y >= -3 && y <= -2) cells.push({ x, y, kind: 'k', body: true })
      else if (wingsUp && x === -2 && y === -4) cells.push({ x, y, kind: 'k', body: true })
      else if (!wingsUp && x >= -1 && x <= 0 && y >= 2 && y <= 3) cells.push({ x, y, kind: 'k', body: true })
    }
  }
  return cells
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

export function buildScene(): string {
  const deerX = COLUMNS - 26
  const deerY = groundTop(deerX) - 6
  const pines = [...pineCells(COLUMNS - 12, groundTop(COLUMNS - 12), 4, 8, false), ...pineCells(COLUMNS - 4, groundTop(COLUMNS - 4) + 1, 3, 8, false)]
  const tree = treeCells()
  const snow = snowCells()

  const style = `
text{font:800 ${CELL - 4}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-anchor:middle}
.pose{opacity:0;animation:turn 18s linear infinite}
.wing{opacity:0;animation:flap 1.6s steps(1) infinite}
.star{animation:twinkle 9s ease-in-out infinite}
.dim{opacity:0;animation:dim 6s ease-in-out infinite alternate}
.glow{animation:breathe 14s ease-in-out infinite alternate}
.fallA{animation:fall 60s linear infinite}.fallB{animation:fall 95s linear infinite}
.swayA{animation:sway 11s ease-in-out infinite alternate}.swayB{animation:sway 15s ease-in-out infinite alternate-reverse}
.birdX{animation:birdX 70s ease-in-out infinite}
.flip{transform-box:fill-box;transform-origin:center;animation:flip 70s steps(1) infinite}
@keyframes turn{0%{opacity:0}1.5%{opacity:1}25%{opacity:1}26.5%{opacity:0}100%{opacity:0}}
@keyframes flap{0%{opacity:1}50%{opacity:0}}
@keyframes twinkle{0%,100%{opacity:0}50%{opacity:.9}}
@keyframes dim{from{opacity:0}to{opacity:var(--peak)}}
@keyframes breathe{from{opacity:.55}to{opacity:1}}
@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${H}px)}}
@keyframes sway{from{transform:translateX(-12px)}to{transform:translateX(12px)}}
@keyframes birdX{0%{transform:translate(${8 * CELL}px,${18 * CELL}px)}50%{transform:translate(${27 * CELL}px,${13 * CELL}px)}100%{transform:translate(${8 * CELL}px,${18 * CELL}px)}}
@keyframes flip{0%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
.birdX{transform:translate(${8 * CELL}px,${18 * CELL}px)}.pose:first-child,.wing:first-child{opacity:1}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}`

  const defs = `
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f4ec"/><stop offset="0.6" stop-color="#f3efe5"/><stop offset="1" stop-color="#efeae0"/></linearGradient>
<radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f0d9a8" stop-opacity="0.75"/><stop offset="0.3" stop-color="#f0d9a8" stop-opacity="0.4"/><stop offset="0.65" stop-color="#f0d9a8" stop-opacity="0.12"/><stop offset="1" stop-color="#f0d9a8" stop-opacity="0"/></radialGradient>
<pattern id="grid" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><path d="M0 0.5h${CELL}M0.5 0v${CELL}" stroke="#b8ad94" stroke-opacity="0.12" fill="none"/></pattern>
<linearGradient id="edges" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="0.22" stop-color="#fff" stop-opacity="0"/><stop offset="0.78" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<pattern id="snowTile" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="${CELL - 2}" height="${CELL - 2}" fill="#f6f3ec" stroke="#fff" stroke-opacity="0.3"/><text x="${CELL / 2}" y="11" fill="#ddd8cb">+</text></pattern>
<mask id="sides" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#edges)"/></mask>`

  const deer = shadowed(shift(reindeerCells([0, 0], 'body'), deerX, deerY), 0.22) + `<g>${GRAZE.map((head, i) => `<g class="pose" style="animation-delay:-${(18 * (4 - i)) / 4}s">${shadowed(shift(reindeerCells(head, 'head'), deerX, deerY), 0.22)}</g>`).join('')}</g>`

  const bird = [true, false].map((up, i) => `<g class="wing" style="animation-delay:-${i * 0.8}s">${mosaic(birdCells(up))}</g>`).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" font-family="monospace"><style>${style}</style><defs>${defs}</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<rect width="${W}" height="${H}" fill="url(#grid)" mask="url(#sides)"/>
<g class="glow"><ellipse cx="${W - 13 * CELL}" cy="${9 * CELL}" rx="520" ry="420" fill="url(#sun)"/></g>
${mosaic(sunCells())}${twinkle(sunCells(), 0.12, '#fffaf0', 0.6)}
${snowfall('far', 46, 11, '#b9b09c', 'fallB', 'swayB', 17)}
${deepSnow()}${mosaic(snow)}${twinkle(snow.filter(c => c.kind !== 'v'), 0.05, '#e2b567', 0.45)}
${shadowed(pines, 0.2)}
${deer}
${shadowed(tree, 0.22)}${twinkle(tree.filter(c => c.kind === 'l' || c.kind === 'y'), 0.7, '#fffaf0', 0.75)}
<g class="birdX"><g class="flip">${bird}</g></g>
${sparkle(1420, 330, 2.2, 2.2, 8)}${sparkle(300, 210, 2, 3.6, 9)}${sparkle(1540, 470, 2, 6.1, 11)}${sparkle(1250, 120, 1.8, 0.7, 7)}${sparkle(90, 120, 1.8, 7.5, 9)}${sparkle(420, 380, 2, 1.9, 8)}
${snowfall('near', 24, 16, '#a99f88', 'fallA', 'swayA', 41)}
</svg>`
}
