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

export async function fetchCalendar(user) {
  const response = await fetch(`https://github.com/users/${user}/contributions`)
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${user}`)
  return parseCalendar(await response.text())
}
