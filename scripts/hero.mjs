import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { fetchCalendar, sumCalendars } from './contributions.mjs'
import { CHAR, PALETTES, bold, box, prompt, span, svgOpen, text, title } from './svg.mjs'

const ICONS = JSON.parse(readFileSync(new URL('./icons.json', import.meta.url), 'utf8'))

export const LOADING_SLOT = { width: 200, height: 200 }
const LOADING_GRAPHIC = ''

const GAP = 10
const TOP = 34

const desktopLayout = () => {
  const W = 840
  const pad = 18
  const half = (W - 3 * GAP) / 2
  const topH = Math.max(aboutHeight(), skillsHeight(half - 2 * pad))
  const full = W - 2 * GAP
  const activityY = TOP + topH + GAP
  const activityH = activityHeight(full - 2 * pad)
  const H = activityY + activityH + GAP
  return {
    W, H, pad,
    about: { x: GAP, y: TOP, w: half, h: topH },
    skills: { x: 2 * GAP + half, y: TOP, w: half, h: topH },
    activity: { x: GAP, y: activityY, w: full, h: activityH },
    aboutStart: { w: full, h: H - TOP - GAP },
    skillsStart: { h: H - TOP - GAP },
    skillsEnter: `translateX(${W}px)`,
    activityEnter: `translateY(${H}px)`,
  }
}

const mobileLayout = () => {
  const W = 420
  const w = W - 2 * GAP
  const pad = 14
  const aboutH = aboutHeight()
  const skillsH = skillsHeight(w - 2 * pad)
  const activityH = activityHeight(w - 2 * pad)
  const skillsY = TOP + aboutH + GAP
  const activityY = skillsY + skillsH + GAP
  const H = activityY + activityH + GAP
  return {
    W, H, pad,
    about: { x: GAP, y: TOP, w, h: aboutH },
    skills: { x: GAP, y: skillsY, w, h: skillsH },
    activity: { x: GAP, y: activityY, w, h: activityH },
    aboutStart: { w, h: aboutH },
    skillsStart: { h: skillsH },
    skillsEnter: `translateY(${H}px)`,
    activityEnter: `translateY(${H}px)`,
  }
}


const TOTAL = 8
const LEVELS = 4
const MERGED_PRS = 31
const SYNC_ZONE = 'Etc/GMT+6'
const EASE = 'animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);'
const T = { whoami: 0.3, loading: 0.8, about: 1.8, split: 3.6, skills: 4.0, split2: 5.6, activity: 6.0, calendar: 6.2, focusBack: 7.6 }
const MOVE = 0.35
const LINE_STEP = 0.09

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

const appear = (tl, t) => tl.add([[0, 'opacity: 0'], [t, 'opacity: 0'], [t + 0.01, 'opacity: 1']])
const between = (tl, from, to) =>
  tl.add([[0, 'opacity: 0'], [from, 'opacity: 0'], [from + 0.01, 'opacity: 1'], [to, 'opacity: 1'], [to + 0.01, 'opacity: 0']])
const except = (tl, from, to) =>
  tl.add([[0, 'opacity: 1'], [from, 'opacity: 1'], [from + 0.01, 'opacity: 0'], [to, 'opacity: 0'], [to + 0.01, 'opacity: 1']])

const move = (tl, t, from) =>
  tl.add([[0, `transform: ${from}`], [t, `transform: ${from}; ${EASE}`], [t + MOVE, 'transform: none']])

const wipe = (tl, t, duration, steps) => {
  const timing = steps ? `animation-timing-function: steps(${steps}, end);` : ''
  return tl.add([[0, 'transform: scaleX(1)'], [t, `transform: scaleX(1); ${timing}`], [t + duration, 'transform: scaleX(0)']])
}

const resize = (tl, pane, sx, sy) => {
  if (sx === 1 && sy === 1) return { cls: '', style: '' }
  const scale = (a, b) => `transform: scale(${a.toFixed(4)}, ${b.toFixed(4)});`
  const stops = tl.add([
    [0, scale(sx, sy)],
    [T.split, `${scale(sx, sy)} ${EASE}`],
    [T.split + MOVE, scale(1, sy)],
    [T.split2, `${scale(1, sy)} ${EASE}`],
    [T.split2 + MOVE, scale(1, 1)],
  ])
  return { cls: 'grow', style: `transform-origin: ${pane.x}px ${pane.y}px; ${stops}` }
}

const typed = (tl, p, x, y, cmd, t) => {
  const width = Math.ceil(cmd.length * CHAR + 10)
  return text(x, y, prompt(p, cmd)) +
    `<rect class="cover" x="${x + 2 * CHAR}" y="${y - 14}" width="${width}" height="19" fill="${p.base}" style="${wipe(tl, t, cmd.length * 0.06, cmd.length)}"/>`
}

const windowFrame = (p, { x, y, w, h }, label, grow, focus) =>
  `<g class="${grow.cls}" style="${grow.style}">${box(x, y, w, h, p.base, p.inactive)}` +
  `<g class="${focus.cls}" style="${focus.style}">${box(x, y, w, h, 'none', 'url(#focus)')}</g></g>` +
  title(p, x, y, label)

export const INTRO = [
  'I led the design, accessibility and front-end teams. I directed the back-end developers daily and worked with DevOps on CI and releases.',
  'I owned hiring, vendors, and the front end, UX, accessibility and performance of our platform. I built the first version of each new feature, then my teams built it for production.',
  'My teams cut accessibility errors across several products and published VPATs and accessibility statements for them. We released every two weeks.',
  'On evenings and weekends, I build and run software for small businesses in my own rural community.',
]

const wrap = (paragraph, width) => paragraph.split(' ').reduce((lines, word) => {
  if (lines.at(-1).length + word.length + 1 > width) lines.push(word)
  else lines[lines.length - 1] += `${lines.at(-1) ? ' ' : ''}${word}`
  return lines
}, [''])

const ABOUT = [
  ['gap', 22],
  ['name', 'Jeremy Whiteford'],
  ['role', 'Engineering leader'],
  ['former', 'Former VP of Digital Experience'],
  ...INTRO.flatMap((paragraph) => [
    ['gap', 10],
    ...wrap(paragraph, 46).map((line) => ['text', line]),
  ]),
]

const aboutLine = (p, kind, value) => {
  if (kind === 'name') return span(value, p.text, `${bold} font-size="18"`)
  if (kind === 'role') return span(value, p.a2, bold)
  if (kind === 'former') return span(value, p.dim)
  return span(value, p.text)
}

const aboutPane = (tl, p, L) => {
  const x = L.about.x + L.pad
  let y = L.about.y + 32
  let t = T.about
  const rows = [typed(tl, p, x, y, 'whoami', T.whoami)]
  for (const [kind, value] of ABOUT) {
    if (kind === 'gap') { y += value; continue }
    y += kind === 'name' ? 24 : 19
    rows.push(text(x, y, aboutLine(p, kind, value), `style="${appear(tl, t)}"`))
    t += LINE_STEP
  }
  return rows.join('\n')
}

const loadingSlot = (tl, L) => {
  const { width, height } = LOADING_SLOT
  const x = L.about.x + (L.aboutStart.w - width) / 2
  const y = L.about.y + (L.aboutStart.h - height) / 2
  return `<g id="loading-slot" class="gone" style="${between(tl, T.loading, T.about)}">` +
    `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" overflow="visible">${LOADING_GRAPHIC}</svg></g>`
}

const SKILLS = [
  ['Leadership', 'a1', [['', 'Engineering teams'], ['', 'Technical direction'], ['', 'Hiring'], ['', 'Vendors'], ['', 'Release management']]],
  ['Architecture and code review', 'a2', [['typescript', 'TypeScript'], ['react', 'React'], ['nextdotjs', 'Next.js'], ['payloadcms', 'Payload CMS']]],
  ['Testing and visual regression', 'foam', [['playwright', 'Playwright'], ['storybook', 'Storybook'], ['chromatic', 'Chromatic']]],
  ['Accessibility and design', 'a2', [['', 'WCAG'], ['', 'VPAT reporting'], ['', 'Design systems']]],
  ['Delivery and operations', 'gold', [['github', 'GitHub'], ['cloudflare', 'Cloudflare'], ['docker', 'Docker'], ['sentry', 'Sentry'], ['jira', 'Jira']]],
  ['AI development', 'a1', [['', 'Agent workflows'], ['', 'Right model for each task']]],
]

const SKILLS_NOTE = 'The tools I use most. I learn the stack each team uses.'

const chip = (p, colour, x, y, [icon, label]) => {
  const glyph = icon
    ? `<path transform="translate(${x} ${y - 11}) scale(0.54)" fill="${colour}" d="${ICONS[icon]}"/>`
    : `<circle cx="${x + 6}" cy="${y - 4.5}" r="2.5" fill="${colour}"/>`
  return glyph + text(x + 18, y, span(label, p.text))
}

const chipWidth = ([, label]) => 18 + label.length * 6.9 + 10

const chipRows = (chips, maxWidth) => {
  const rows = [[]]
  let used = 0
  for (const c of chips) {
    if (used + chipWidth(c) > maxWidth && rows.at(-1).length > 0) { rows.push([]); used = 0 }
    rows.at(-1).push(c)
    used += chipWidth(c)
  }
  return rows
}

const aboutHeight = () =>
  ABOUT.reduce((h, [kind, value]) => h + (kind === 'gap' ? value : kind === 'name' ? 24 : 19), 32) + 20

const skillsHeight = (width) =>
  SKILLS.reduce((h, [, , chips]) => h + 22 + chipRows(chips, width).length * 19, 4) + 26 + 18

const CALENDAR_TOP = 72
const MAX_COLUMNS = 53

const activityHeight = (width) => Math.round(CALENDAR_TOP + 7 * (width / MAX_COLUMNS) + 44)

export const LAYOUTS = { desktop: desktopLayout(), mobile: mobileLayout() }

const skillsPane = (tl, p, L) => {
  const x = L.skills.x + L.pad
  let y = L.skills.y + 4
  const parts = SKILLS.map(([heading, colour, chips], i) => {
    y += 22
    const head = text(x, y, span(heading, p.dim, bold), 'font-size="11"')
    const lines = chipRows(chips, L.skills.w - 2 * L.pad).map((row) => {
      y += 19
      let cx = x
      return row.map((c) => { const out = chip(p, p[colour], cx, y, c); cx += chipWidth(c); return out }).join('')
    })
    return `<g style="${appear(tl, T.skills + i * 0.2)}">${head}${lines.join('')}</g>`
  })
  const note = text(x, y + 26, span(SKILLS_NOTE, p.dim), `font-size="11" style="${appear(tl, T.skills + SKILLS.length * 0.2)}"`)
  parts.push(note)
  return `<g font-size="11.5">${parts.join('\n')}</g>`
}

export function quartilesOf(counts) {
  const active = counts.filter((count) => count > 0).sort((a, b) => a - b)
  if (active.length === 0) return [1, 1, 1]
  return [1, 2, 3].map((q) => active[Math.ceil((active.length * q) / LEVELS) - 1])
}

export function levelFor(count, quartiles) {
  if (count === 0) return 0
  const below = quartiles.findIndex((limit) => count <= limit)
  return below === -1 ? LEVELS : below + 1
}

const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay()
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const monthLabels = (p, entries, offset, x, y, step) => {
  let last = -4
  return entries.flatMap(([date], i) => {
    const column = Math.floor((i + offset) / 7)
    if (date.slice(8) !== '01' || column - last < 3) return []
    last = column
    return [text(x + column * step, y, span(MONTHS[Number(date.slice(5, 7)) - 1], p.dim), 'font-size="10"')]
  }).join('')
}

const round = (n) => Math.round(n * 100) / 100

const calendar = (p, days, x, y, width) => {
  const entries = [...days]
  const offset = weekdayOf(entries[0][0])
  const columns = Math.ceil((entries.length + offset) / 7)
  const step = width / columns
  const cell = round(step * 0.84)
  const gap = step - cell
  const quartiles = quartilesOf(entries.map(([, c]) => c))
  const radius = cell > 8 ? 2 : 1
  const cells = entries.map(([, count], i) => {
    const slot = i + offset
    const fill = p.cells[levelFor(count, quartiles)]
    return `<rect class="day" x="${round(x + gap / 2 + Math.floor(slot / 7) * step)}" y="${round(y + (slot % 7) * step)}" width="${cell}" height="${cell}" rx="${radius}" fill="${fill}"/>`
  })
  return { svg: monthLabels(p, entries, offset, x, y - 6, step) + cells.join(''), height: 7 * step }
}

const activityPane = (tl, p, L, days, total) => {
  const x = L.activity.x + L.pad
  const y = L.activity.y
  const width = L.activity.w - 2 * L.pad
  const calendarY = y + CALENDAR_TOP
  const grid = calendar(p, days, x, calendarY, width)
  return [
    `<g style="${appear(tl, T.activity)}">`,
    text(x, y + 30, span(total, p.gold, `${bold} font-size="16"`) + span(' contributions in the last 12 months', p.text), 'font-size="12"'),
    text(x, y + 47, span('across all my GitHub accounts', p.dim), 'font-size="11"'),
    '</g>',
    grid.svg,
    `<rect class="cover" x="${x - 2}" y="${calendarY - 16}" width="${width + 6}" height="${grid.height + 20}" fill="${p.base}" style="${wipe(tl, T.calendar, 1)}"/>`,
    text(x, calendarY + grid.height + 22, span(String(MERGED_PRS), p.gold, bold) + span(' merged pull requests to open-source projects', p.text), `font-size="12" style="${appear(tl, T.calendar + 1.1)}"`),
  ].join('\n')
}

const topBar = (p, L, updated) => [
  `<rect width="${L.W}" height="${L.H}" fill="${p.desk}"/>`,
  `<rect x="${GAP}" y="6" width="${L.W - 2 * GAP}" height="20" rx="4" fill="${p.bar}"/>`,
  text(GAP + 10, 20, span('jeremywhiteford', p.text, bold), 'font-size="11"'),
  text(L.W - GAP - 10, 20, span('● live', p.foam, bold) + span(` · synced ${updated}`, p.dim), 'text-anchor="end" font-size="11"'),
]

const windows = (tl, p, L, days, total) => {
  const growAbout = resize(tl, L.about, L.aboutStart.w / L.about.w, L.aboutStart.h / L.about.h)
  const growSkills = resize(tl, L.skills, 1, L.skillsStart.h / L.skills.h)
  const about = windowFrame(p, L.about, 'About', growAbout, { cls: '', style: except(tl, T.split, T.focusBack) })
  const skills = windowFrame(p, L.skills, 'Expertise', growSkills, { cls: 'gone', style: between(tl, T.split, T.split2) })
  const activity = windowFrame(p, L.activity, 'Activity · rebuilt nightly', { cls: '', style: '' }, { cls: 'gone', style: between(tl, T.split2, T.focusBack) })
  return [
    `<g>${about}${loadingSlot(tl, L)}${aboutPane(tl, p, L)}</g>`,
    `<g style="${appear(tl, T.split)}"><g style="${move(tl, T.split, L.skillsEnter)}">${skills}${skillsPane(tl, p, L)}</g></g>`,
    `<g style="${appear(tl, T.split2)}"><g style="${move(tl, T.split2, L.activityEnter)}">${activity}${activityPane(tl, p, L, days, total)}</g></g>`,
  ].join('\n')
}

const STATIC_CSS = `
  .gone { opacity: 0; }
  .grow { transform-box: view-box; }
  .cover { transform-box: fill-box; transform-origin: right; transform: scaleX(0); shape-rendering: crispEdges; }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`

const summary = (total, updated) => [
  'Jeremy Whiteford, engineering leader and former VP of Digital Experience.',
  ...INTRO,
  `Expertise: ${SKILLS.map(([h, , chips]) => `${h}: ${chips.map(([, l]) => l).join(', ')}`).join('. ')}. ${SKILLS_NOTE}`,
  `Activity: ${total} contributions in the last 12 months, across all my GitHub accounts, rebuilt every night, last synced ${updated}. ${MERGED_PRS} merged pull requests to open-source projects.`,
].join(' ')

export function renderHero(p, days, updated, L = LAYOUTS.desktop) {
  const tl = createTimeline()
  const total = [...days.values()].reduce((sum, c) => sum + c, 0).toLocaleString('en-CA')
  const body = windows(tl, p, L, days, total)
  return [
    svgOpen(L.W, L.H, summary(total, updated)),
    `<style>${STATIC_CSS}\n${tl.css()}</style>`,
    `<defs><linearGradient id="focus" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.a1}"/><stop offset="1" stop-color="${p.a2}"/></linearGradient></defs>`,
    ...topBar(p, L, updated),
    body,
    '</svg>',
  ].join('\n')
}

export function syncLabel(now) {
  const part = (options) => new Intl.DateTimeFormat('en-US', { timeZone: SYNC_ZONE, ...options }).format(now)
  const time = part({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  return `${part({ month: 'short' })} ${part({ day: 'numeric' })}, ${time}`
}

async function main(users, outDir) {
  if (users.length === 0) throw new Error('Give at least one GitHub user name')
  const days = sumCalendars(await Promise.all(users.map(fetchCalendar)))
  const updated = syncLabel(new Date())
  await mkdir(outDir, { recursive: true })
  const files = Object.entries(PALETTES).flatMap(([name, p]) => [
    writeFile(`${outDir}/hero-${name}.svg`, renderHero(p, days, updated, LAYOUTS.desktop)),
    writeFile(`${outDir}/hero-${name}-mobile.svg`, renderHero(p, days, updated, LAYOUTS.mobile)),
  ])
  await Promise.all(files)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2), process.env.OUT_DIR ?? 'dist')
}
