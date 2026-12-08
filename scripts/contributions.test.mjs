import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseCalendar, sumCalendars } from './contributions.mjs'

const day = (id, date) =>
  `<td tabindex="0" data-ix="0" style="width: 10px" data-date="${date}" id="${id}" data-level="1" class="ContributionCalendar-day"></td>`

const tip = (id, text) =>
  `<tool-tip id="tooltip-${id}" for="${id}" popover="manual" class="sr-only">${text}</tool-tip>`

const calendarHtml = (entries) =>
  entries
    .map(([id, date, text]) => day(id, date) + tip(id, text))
    .join('\n')

test('parseCalendar reads the count from each day tooltip', () => {
  const html = calendarHtml([
    ['c-0-0', '2026-12-06', '3 contributions on December 6th.'],
    ['c-1-0', '2026-12-07', '1 contribution on December 7th.'],
  ])
  assert.deepEqual(
    parseCalendar(html),
    new Map([
      ['2026-12-06', 3],
      ['2026-12-07', 1],
    ]),
  )
})

test('parseCalendar reads "No contributions" as zero', () => {
  const html = calendarHtml([['c-0-0', '2026-12-06', 'No contributions on December 6th.']])
  assert.equal(parseCalendar(html).get('2026-12-06'), 0)
})

test('parseCalendar reads counts with a thousands separator', () => {
  const html = calendarHtml([['c-0-0', '2026-12-06', '1,204 contributions on December 6th.']])
  assert.equal(parseCalendar(html).get('2026-12-06'), 1204)
})

test('parseCalendar throws when the page holds no calendar days', () => {
  assert.throws(() => parseCalendar('<html></html>'), /no calendar days/)
})

test('sumCalendars adds the counts of each date across accounts', () => {
  const a = new Map([
    ['2026-12-06', 2],
    ['2026-12-07', 0],
  ])
  const b = new Map([
    ['2026-12-06', 5],
    ['2026-12-07', 4],
  ])
  assert.deepEqual(
    sumCalendars([a, b]),
    new Map([
      ['2026-12-06', 7],
      ['2026-12-07', 4],
    ]),
  )
})
