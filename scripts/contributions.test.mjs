import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  levelFor,
  parseCalendar,
  quartilesOf,
  renderSvg,
  sumCalendars,
} from './contributions.mjs'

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

test('quartilesOf ignores days with no contributions', () => {
  assert.deepEqual(quartilesOf([0, 0, 1, 2, 3, 4, 5, 6, 7, 8]), [2, 4, 6])
})

test('levelFor gives level 0 to a day with no contributions', () => {
  assert.equal(levelFor(0, [2, 4, 6]), 0)
})

test('levelFor puts each active day in the quartile its count falls in', () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7, 500].map((count) => levelFor(count, [2, 4, 6])),
    [1, 1, 2, 2, 3, 3, 4, 4],
  )
})

test('renderSvg states the combined total in its accessible label', () => {
  const days = new Map([
    ['2026-12-06', 1200],
    ['2026-12-07', 34],
  ])
  assert.match(renderSvg(days, '2026-12-07'), /aria-label="1,234 contributions in the last year/)
})

test('renderSvg draws one cell for each day', () => {
  const days = new Map([
    ['2026-12-05', 0],
    ['2026-12-06', 1],
    ['2026-12-07', 2],
  ])
  assert.equal(renderSvg(days, '2026-12-07').match(/<rect class="day"/g).length, 3)
})

test('renderSvg shows the date of the last update', () => {
  const days = new Map([['2026-12-07', 3]])
  assert.match(renderSvg(days, '2026-12-07'), />updated 2026-12-07</)
})
