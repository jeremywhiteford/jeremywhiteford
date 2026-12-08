import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { fetchCalendar, sumCalendars } from './contributions.mjs'

export const PALETTES = {
  dark: {
    desk: '#121019', bar: '#1f1d2e', base: '#191724', surface: '#26233a', text: '#e0def4',
    dim: '#908caa', a1: '#ebbcba', a2: '#c4a7e7', foam: '#9ccfd8', gold: '#f6c177',
    love: '#eb6f92', pine: '#31748f', inactive: '#403d52',
  },
  light: {
    desk: '#f2e9e1', bar: '#fffaf3', base: '#faf4ed', surface: '#f2e9e1', text: '#575279',
    dim: '#797593', a1: '#d7827e', a2: '#907aa9', foam: '#56949f', gold: '#ea9d34',
    love: '#b4637a', pine: '#286983', inactive: '#dfdad9',
  },
}

const W = 840
const H = 540
const GAP = 10
const TOP = 34
const HALF = (W - 3 * GAP) / 2
const FULL_H = H - TOP - GAP
const RIGHT_H = (FULL_H - GAP) / 2
const LEFT_X = GAP
const RIGHT_X = 2 * GAP + HALF
const LOWER_Y = TOP + RIGHT_H + GAP
const CHAR = 7.25
const TOTAL = 10
const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"

const T = {
  whoami: 0.4, think: 0.9, whoamiOut: 2.4, cat: 3.2, catOut: 4.0, numbers: 4.3, cursor: 4.7,
  split: 4.9, pane2: 5.0, fetch: 5.4, fetchOut: 6.0, split2: 7.0, pane3: 7.1, btop: 7.5,
  bars: 8.3, meters: 9.0,
}
const MOVE = 0.35
const POP = 0.3
const TYPE_SPEED = 0.06

const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const pct = (t) => `${Math.min(100, (t / TOTAL) * 100).toFixed(2)}%`

const createTimeline = () => {
  const frames = []
  const add = (stops) => {
    const name = `k${frames.length}`
    const body = stops.map(([t, css]) => `${pct(t)} { ${css} }`).join(' ')
    frames.push(`@keyframes ${name} { 0% { ${stops[0][1]} } ${body} 100% { ${stops.at(-1)[1]} } }`)
    return `animation: ${name} ${TOTAL}s linear both;`
  }
  return { add, css: () => frames.join('\n') }
}

const appear = (tl, t) => tl.add([[0, 'opacity: 0'], [t, 'opacity: 0'], [t + 0.15, 'opacity: 1']])

const between = (tl, from, to) =>
  tl.add([[0, 'opacity: 0'], [from, 'opacity: 0'], [from + 0.1, 'opacity: 1'], [to, 'opacity: 1'], [to + 0.1, 'opacity: 0']])

const wipe = (tl, t, duration, steps) => {
  const timing = steps ? `animation-timing-function: steps(${steps}, end);` : ''
  return tl.add([[0, 'transform: scaleX(1)'], [t, `transform: scaleX(1); ${timing}`], [t + duration, 'transform: scaleX(0)']])
}

const popin = (tl, t) =>
  tl.add([[0, 'opacity: 0; transform: scale(0.85)'], [t, 'opacity: 0; transform: scale(0.85)'], [t + POP, 'opacity: 1; transform: scale(1)']])

const text = (x, y, content, extra = '') => `<text x="${x}" y="${y}" ${extra}>${content}</text>`
const span = (content, fill, extra = '') => `<tspan fill="${fill}" ${extra}>${esc(content)}</tspan>`
const bold = 'font-weight="700"'
const prompt = (cmd, p) => span('❯ ', p.foam, bold) + span(cmd, p.text)

const cover = (tl, p, x, y, width, t, duration, steps) =>
  `<rect class="cover" x="${x}" y="${y}" width="${width}" height="18" fill="${p.base}" style="${wipe(tl, t, duration, steps)}"/>`

const command = (tl, p, x, y, cmd, t) => {
  const duration = cmd.length * TYPE_SPEED
  const width = Math.ceil(cmd.length * CHAR + 10)
  const shown = `style="${appear(tl, Math.max(0, t - 0.25))}"`
  return `<g ${shown}>${text(x, y, prompt(cmd, p))}</g>` + cover(tl, p, x + 2 * CHAR, y - 13, width, t, duration, cmd.length)
}

const line = (tl, x, y, content, t, extra = '') => text(x, y, content, `${extra} style="${appear(tl, t)}"`)

const rotate = ([x, y, z], ax, ay) => {
  const x1 = x * Math.cos(ay) + z * Math.sin(ay)
  const z1 = -x * Math.sin(ay) + z * Math.cos(ay)
  return [x1, y * Math.cos(ax) - z1 * Math.sin(ax), y * Math.sin(ax) + z1 * Math.cos(ax)]
}

const latticeNodes = () => {
  const phi = (1 + Math.sqrt(5)) / 2
  const nodes = [[0, 0, 0]]
  for (const a of [-1, 1]) for (const b of [-phi, phi]) nodes.push([0, a, b], [a, b, 0], [b, 0, a])
  return nodes.map((node) => rotate(node.map((v) => v / 1.9), 0.5, 0.6))
}

const latticeEdges = (nodes) =>
  nodes.flatMap((a, i) => nodes.slice(i + 1).filter((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.1).map((b) => [a, b]))

const lattice = (tl, p, cx, cy, r) => {
  const nodes = latticeNodes()
  const at = ([x, y]) => [(cx + x * r).toFixed(1), (cy + y * r).toFixed(1)]
  const edges = latticeEdges(nodes).map(([a, b]) => {
    const [[x1, y1], [x2, y2]] = [at(a), at(b)]
    const depth = (0.35 + 0.35 * ((a[2] + b[2]) / 2 + 1)).toFixed(2)
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${p.dim}" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="0.1 4" opacity="${depth}"/>`
  })
  const edgeFade = tl.add([[0, 'opacity: 0'], [T.think + 0.1, 'opacity: 0'], [T.whoamiOut - 0.1, 'opacity: 1']])
  const dots = nodes.map((node, i) => {
    const [x, y] = at(node)
    const size = (3 + 2 * (node[2] + 1)).toFixed(1)
    const fill = i === 0 ? p.a1 : i % 3 === 0 ? p.a2 : p.text
    const opacity = (0.55 + 0.25 * (node[2] + 1)).toFixed(2)
    const pulse = `animation-delay: ${(3 + i * 0.23).toFixed(2)}s`
    return `<g class="pulse" style="${pulse}"><circle cx="${x}" cy="${y}" r="${size}" fill="${fill}" opacity="${opacity}" style="${appear(tl, T.think + i * 0.1)}"/></g>`
  })
  const halo = `<circle class="spin" cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="none" stroke="${p.a1}" stroke-width="1" stroke-dasharray="0.1 5" stroke-linecap="round" opacity="0.6"/>`
  return [halo, `<g style="${edgeFade}">`, ...edges, '</g>', ...dots].join('\n')
}

const thinking = (tl, p, x, y) =>
  `<g class="gone" style="${between(tl, T.think, T.whoamiOut - 0.1)}">` +
  `<circle class="spin" cx="${x + 6}" cy="${y - 4}" r="5" fill="none" stroke="${p.a2}" stroke-width="2" stroke-dasharray="4 3"/>` +
  text(x + 18, y, span('thinking', p.dim)) + '</g>'

const paneOne = (tl, p) => {
  const x = LEFT_X + 18
  const rows = []
  let y = TOP + 210
  const next = (dy) => { y += dy; return y }
  rows.push(command(tl, p, x, next(0), 'whoami', T.whoami))
  rows.push(thinking(tl, p, x, next(24)))
  const out = [
    [0, span('Jeremy Whiteford', p.text, `${bold} font-size="16"`)],
    [18, span('I lead engineering teams, and I build', p.text)],
    [17, span('the systems that let AI do the routine work.', p.text)],
    [22, span('Most recently VP of Digital Experience.', p.dim)],
    [17, span('I led teams and reviewed their work.', p.dim)],
  ]
  out.forEach(([dy, content], i) => rows.push(line(tl, x, next(dy), content, T.whoamiOut + i * 0.12)))
  rows.push(command(tl, p, x, next(28), 'cat now.txt', T.cat))
  rows.push(line(tl, x, next(20), span('Part time: ', p.dim) + span('Flagstaff Websites', p.a2, bold), T.catOut))
  rows.push(line(tl, x, next(17), span('a tech business for people in my county.', p.text), T.catOut + 0.12))
  const numbers = [['5,081', 'platform commits'], ['8', 'client sites live'], ['751', 'harness commits']]
  numbers.forEach(([n, label], i) => {
    const yy = next(i === 0 ? 28 : 17)
    const style = `style="${appear(tl, T.numbers + i * 0.12)}"`
    rows.push(`<g ${style}>${text(x + 40, yy, span(n, p.gold, bold), 'text-anchor="end"')}${text(x + 50, yy, span(label, p.text))}</g>`)
  })
  const cy = next(30)
  rows.push(text(x, cy, prompt('', p), `style="${appear(tl, T.cursor)}"`))
  rows.push(`<g class="blink"><rect x="${x + 2 * CHAR}" y="${cy - 12}" width="8" height="15" fill="${p.a1}" style="${appear(tl, T.cursor)}"/></g>`)
  return rows.join('\n')
}

const fetchLogo = (x, y, p) => {
  const art = ['..##..', '.#..#.', '#.##.#', '#.##.#', '.#..#.', '..##..']
  return art.flatMap((row, r) => [...row].map((c, k) =>
    c === '#' ? `<circle cx="${x + k * 11}" cy="${y + r * 11}" r="3.6" fill="${r < 3 ? p.a1 : p.a2}"/>` : '')).join('')
}

const STACK = [
  ['OS', 'Cloudflare Workers'],
  ['Stack', 'Next.js · Payload · TS'],
  ['Data', 'D1 · R2'],
  ['Agents', 'Claude Code · Codex · Cursor'],
  ['Review', 'CodeRabbit · me'],
  ['Tests', 'Vitest · CI gates'],
  ['Editor', 'Neovim · zsh'],
]

const paneTwo = (tl, p) => {
  const x = RIGHT_X + 18
  const ix = RIGHT_X + 112
  const y = TOP
  const rows = STACK.map(([key, value], i) => {
    const yy = y + 77 + i * 18
    return `<g style="${appear(tl, T.fetchOut + 0.1 + i * 0.08)}">${text(ix, yy, span(key, p.a1, bold))}${text(ix + 60, yy, span(value, p.text))}</g>`
  })
  const swatches = [p.love, p.a1, p.gold, p.foam, p.pine, p.a2, p.dim, p.text].map((c, i) =>
    `<rect x="${ix + i * 20}" y="${y + RIGHT_H - 26}" width="16" height="10" rx="2" fill="${c}"/>`).join('')
  return [
    command(tl, p, x, y + 26, 'fastfetch', T.fetch),
    `<g style="${appear(tl, T.fetchOut)}">${fetchLogo(x + 10, y + 66, p)}`,
    text(ix, y + 52, span('jeremy', p.a1, bold) + span('@', p.text) + span('flagstaff', p.a2, bold)),
    `<line x1="${ix}" y1="${y + 59}" x2="${ix + 150}" y2="${y + 59}" stroke="${p.inactive}"/></g>`,
    ...rows,
    `<g style="${appear(tl, T.fetchOut + 0.8)}">${swatches}</g>`,
  ].join('\n')
}

export const weeklyTotals = (days) => {
  const counts = [...days.values()]
  return Array.from({ length: Math.ceil(counts.length / 7) }, (_, w) =>
    counts.slice(w * 7, w * 7 + 7).reduce((sum, c) => sum + c, 0))
}

const bars = (p, x, baseY, width, weeks) => {
  const max = Math.max(1, ...weeks)
  const step = width / weeks.length
  return weeks.map((v, i) => {
    const h = Math.max(1.5, (v / max) * 52)
    const share = v / max
    const fill = share > 0.66 ? p.a1 : share > 0.33 ? p.a2 : p.pine
    return `<rect x="${(x + i * step).toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${(step - 1.5).toFixed(1)}" height="${h.toFixed(1)}" rx="1" fill="${fill}"/>`
  }).join('')
}

const METERS = [
  ['sites', 8, '8 live', 'foam'],
  ['review', 12, 'human', 'a2'],
  ['release', 12, 'manual, after staging', 'gold'],
  ['agents', 7, 'observe → draft → post', 'a1'],
  ['tests', 12, 'gate every merge', 'pine'],
]

const meter = (tl, p, x, y, [label, filled, value, colour], i) => {
  const blocks = Array.from({ length: 12 }, (_, k) =>
    `<rect x="${x + 70 + k * 9}" y="${y - 9}" width="7" height="10" rx="1" fill="${k < filled ? p[colour] : p.surface}"/>`).join('')
  const start = T.meters + i * 0.15
  return `<g style="${appear(tl, start)}">${text(x, y, span(label, p.dim))}</g>${blocks}${text(x + 186, y, span(value, p.text))}` +
    `<rect class="cover" x="${x + 68}" y="${y - 12}" width="${RIGHT_X + HALF - 4 - (x + 68)}" height="16" fill="${p.base}" style="${wipe(tl, start, 0.4)}"/>`
}

const label = (p, x, y, content, anchor = 'start') =>
  text(x, y, content, `font-size="10" text-anchor="${anchor}" style="paint-order: stroke" stroke="${p.base}" stroke-width="6"`)

const paneThree = (tl, p, days, total) => {
  const x = RIGHT_X + 18
  const y = LOWER_Y
  const width = HALF - 36
  const chart = [
    `<rect x="${x - 6}" y="${y + 38}" width="${HALF - 24}" height="74" rx="6" fill="none" stroke="${p.inactive}"/>`,
    label(p, x + 4, y + 42, span(' commits / week ', p.a1, bold)),
    label(p, RIGHT_X + HALF - 22, y + 42, span(` ${total} in 12 months `, p.text), 'end'),
  ].join('')
  return [
    command(tl, p, x, y + 26, 'btop --commits', T.btop),
    `<g style="${appear(tl, T.bars - 0.1)}">${chart}</g>`,
    bars(p, x, y + 104, width, weeklyTotals(days)),
    `<rect class="cover" x="${x - 2}" y="${y + 46}" width="${width + 4}" height="60" fill="${p.base}" style="${wipe(tl, T.bars, 0.7)}"/>`,
    ...METERS.map((m, i) => meter(tl, p, x, y + 134 + i * 21, m, i)),
  ].join('\n')
}

const topBar = (p, updated) => [
  `<rect width="${W}" height="${H}" fill="${p.desk}"/>`,
  `<rect x="${GAP}" y="6" width="${W - 2 * GAP}" height="20" rx="6" fill="${p.bar}"/>`,
  ...[1, 2, 3].map((n, i) => {
    const x = GAP + 8 + i * 22
    const active = n === 1
    return `<rect x="${x}" y="10" width="18" height="12" rx="4" fill="${active ? p.a1 : 'none'}"/>` +
      text(x + 9, 20, span(String(n), active ? p.base : p.dim), `text-anchor="middle" font-size="10" ${bold}`)
  }),
  text(W / 2, 20, span('jeremywhiteford', p.text, bold) + span(' · hyprland', p.dim), 'text-anchor="middle" font-size="11"'),
  text(W - GAP - 10, 20, span('● ', p.foam) + span(`synced ${updated}`, p.dim), 'text-anchor="end" font-size="11"'),
]

const frame = (x, y, w, h, stroke) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="${stroke}" stroke-width="2"/>`

const background = (x, y, w, h, p) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${p.base}"/>`

const windows = (tl, p, days, total) => {
  const leftEarly = tl.add([[0, 'opacity: 1; transform: scaleX(1)'], [T.split, 'opacity: 1; transform: scaleX(1)'], [T.split + MOVE, `opacity: 1; transform: scaleX(${(HALF / (W - 2 * GAP)).toFixed(3)})`], [T.split + MOVE + 0.01, 'opacity: 0']])
  const rightEarly = tl.add([[0, 'opacity: 1; transform: scaleY(1)'], [T.split2, 'opacity: 1; transform: scaleY(1)'], [T.split2 + MOVE, `opacity: 1; transform: scaleY(${(RIGHT_H / FULL_H).toFixed(3)})`], [T.split2 + MOVE + 0.01, 'opacity: 0']])
  const slide = tl.add([[0, `transform: translateX(${(W / 2 - GAP - HALF / 2).toFixed(1)}px)`], [T.split, `transform: translateX(${(W / 2 - GAP - HALF / 2).toFixed(1)}px)`], [T.split + MOVE, 'transform: translateX(0px)']])
  return [
    `<g class="pop" style="${popin(tl, 0)}">`,
    `<g class="grow-x gone" style="${leftEarly}">${background(LEFT_X, TOP, W - 2 * GAP, FULL_H, p)}${frame(LEFT_X, TOP, W - 2 * GAP, FULL_H, 'url(#focus)')}</g>`,
    `<g style="${appear(tl, T.split + MOVE)}">${background(LEFT_X, TOP, HALF, FULL_H, p)}${frame(LEFT_X, TOP, HALF, FULL_H, p.inactive)}</g>`,
    `<g style="${slide}">${lattice(tl, p, LEFT_X + HALF / 2, TOP + 100, 80)}</g>`,
    paneOne(tl, p),
    '</g>',
    `<g class="pop" style="${popin(tl, T.pane2)}">`,
    `<g class="grow-y gone" style="${rightEarly}">${background(RIGHT_X, TOP, HALF, FULL_H, p)}${frame(RIGHT_X, TOP, HALF, FULL_H, 'url(#focus)')}</g>`,
    `<g style="${appear(tl, T.split2 + MOVE)}">${background(RIGHT_X, TOP, HALF, RIGHT_H, p)}${frame(RIGHT_X, TOP, HALF, RIGHT_H, p.inactive)}</g>`,
    paneTwo(tl, p),
    '</g>',
    `<g class="pop" style="${popin(tl, T.pane3)}">`,
    background(RIGHT_X, LOWER_Y, HALF, RIGHT_H, p),
    frame(RIGHT_X, LOWER_Y, HALF, RIGHT_H, 'url(#focus)'),
    paneThree(tl, p, days, total),
    '</g>',
  ].join('\n')
}

const STATIC_CSS = `
  .pop { transform-box: fill-box; transform-origin: center; }
  .grow-x { transform-box: fill-box; transform-origin: left; }
  .grow-y { transform-box: fill-box; transform-origin: top; }
  .gone { opacity: 0; }
  .cover { transform-box: fill-box; transform-origin: right; transform: scaleX(0); shape-rendering: crispEdges; }
  .spin { transform-box: fill-box; transform-origin: center; animation: spin 14s linear infinite; }
  .pulse { animation: pulse 2.6s ease-in-out infinite alternate; }
  .blink { animation: blink 1.1s steps(1) ${TOTAL}s infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { to { opacity: 0.45; } }
  @keyframes blink { 50% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`

const summary = (total, updated) => [
  'Jeremy Whiteford. I lead engineering teams, and I build the systems that let AI do the routine work.',
  'Most recently VP of Digital Experience. I led teams and reviewed their work.',
  'Part time: Flagstaff Websites, a tech business for people in my county.',
  '5,081 platform commits, 8 client sites live, 751 harness commits.',
  `Stack: ${STACK.map(([k, v]) => `${k} ${v}`).join(', ')}.`,
  `${total} contributions in the last 12 months, synced ${updated}.`,
  'Every UX and accessibility change gets a human review, and every release is manual, after staging.',
].join(' ')

export function renderHero(p, days, updated) {
  const tl = createTimeline()
  const total = [...days.values()].reduce((sum, c) => sum + c, 0).toLocaleString('en-CA')
  const body = windows(tl, p, days, total)
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(summary(total, updated))}" font-family="${FONT}" font-size="12">`,
    `<style>${STATIC_CSS}\n${tl.css()}</style>`,
    `<defs><linearGradient id="focus" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.a1}"/><stop offset="1" stop-color="${p.a2}"/></linearGradient></defs>`,
    ...topBar(p, updated),
    body,
    '</svg>',
  ].join('\n')
}

const syncDate = (now) => now.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' })

async function main(users, outDir) {
  if (users.length === 0) throw new Error('Give at least one GitHub user name')
  const days = sumCalendars(await Promise.all(users.map(fetchCalendar)))
  const updated = syncDate(new Date())
  await mkdir(outDir, { recursive: true })
  await Promise.all(Object.entries(PALETTES).map(([name, p]) =>
    writeFile(`${outDir}/hero-${name}.svg`, renderHero(p, days, updated))))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2), process.env.OUT_DIR ?? 'dist')
}
