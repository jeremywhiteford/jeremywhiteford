import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const CELL = 10
const STEP = 13
const DAYS_PER_WEEK = 7
const LEVELS = 4
const HEADER = 44
const FOOTER = 34
const MARGIN = 20
const WIDTH = 840
const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"

const TERMINAL = {
  background: '#0d1117',
  border: '#30363d',
  text: '#e6edf3',
  dim: '#8b949e',
  cells: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
}

const DAY_CELL = /<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bid="([^"]+)"/g
const TOOLTIP = /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g
const COUNT = /^([\d,]+) contributions? on/

const countFromTooltip = (text) => {
  const match = COUNT.exec(text.trim())
  return match ? Number(match[1].replaceAll(',', '')) : 0
}

export function parseCalendar(html) {
  const counts = new Map(
    [...html.matchAll(TOOLTIP)].map(([, id, text]) => [id, countFromTooltip(text)]),
  )
  const days = [...html.matchAll(DAY_CELL)]
  if (days.length === 0) throw new Error('The page holds no calendar days')
  return new Map(
    days
      .map(([, date, id]) => [date, counts.get(id) ?? 0])
      .sort(([a], [b]) => a.localeCompare(b)),
  )
}

export function sumCalendars(calendars) {
  const dates = [...new Set(calendars.flatMap((calendar) => [...calendar.keys()]))].sort()
  return new Map(
    dates.map((date) => [date, calendars.reduce((sum, c) => sum + (c.get(date) ?? 0), 0)]),
  )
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

const cellSvg = (date, count, index, offset, quartiles, left) => {
  const slot = index + offset
  const x = left + Math.floor(slot / DAYS_PER_WEEK) * STEP
  const y = HEADER + (slot % DAYS_PER_WEEK) * STEP
  const fill = TERMINAL.cells[levelFor(count, quartiles)]
  return `<rect class="day" x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${fill}"><title>${count} on ${date}</title></rect>`
}

const textSvg = (x, y, fill, content, anchor = 'start') =>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="${anchor}">${content}</text>`

export function renderSvg(days, updated) {
  const entries = [...days]
  const offset = weekdayOf(entries[0][0])
  const quartiles = quartilesOf(entries.map(([, count]) => count))
  const total = entries.reduce((sum, [, count]) => sum + count, 0).toLocaleString('en-CA')
  const weeks = Math.ceil((entries.length + offset) / DAYS_PER_WEEK)
  const width = Math.max(WIDTH, MARGIN * 2 + weeks * STEP)
  const left = Math.round((width - weeks * STEP + (STEP - CELL)) / 2)
  const height = HEADER + DAYS_PER_WEEK * STEP + FOOTER
  const label = `${total} contributions in the last year, across all my accounts`
  const cells = entries.map(([date, count], i) => cellSvg(date, count, i, offset, quartiles, left))
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">`,
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="${TERMINAL.background}" stroke="${TERMINAL.border}"/>`,
    `<g font-family="${FONT}" font-size="14">`,
    textSvg(left, 28, TERMINAL.text, label),
    textSvg(width - left, height - 14, TERMINAL.dim, `updated ${updated}`, 'end'),
    '</g>',
    ...cells,
    '</svg>',
  ].join('\n')
}

const fetchCalendar = async (user) => {
  const response = await fetch(`https://github.com/users/${user}/contributions`)
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${user}`)
  return parseCalendar(await response.text())
}

async function main(users, outDir) {
  if (users.length === 0) throw new Error('Give at least one GitHub user name')
  const days = sumCalendars(await Promise.all(users.map(fetchCalendar)))
  await mkdir(outDir, { recursive: true })
  const updated = new Date().toISOString().slice(0, 10)
  await writeFile(`${outDir}/contributions.svg`, renderSvg(days, updated))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2), process.env.OUT_DIR ?? 'dist')
}
