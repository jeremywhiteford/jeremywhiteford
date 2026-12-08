import assert from 'node:assert/strict'
import { test } from 'node:test'

import { PALETTES, renderHero, weeklyTotals } from './hero.mjs'

const daysFrom = (counts) =>
  new Map(counts.map((count, i) => [`2026-01-${String(i + 1).padStart(2, '0')}`, count]))

test('weeklyTotals adds the counts of each run of seven days', () => {
  assert.deepEqual(weeklyTotals(daysFrom([1, 1, 1, 1, 1, 1, 1, 5, 0])), [7, 5])
})

test('renderHero states the yearly total in its accessible label', () => {
  const svg = renderHero(PALETTES.dark, daysFrom([1200, 34]), 'Dec 7')
  assert.match(svg, /aria-label="[^"]*1,234 contributions in the last 12 months/)
})

test('renderHero shows the date of the last sync', () => {
  assert.match(renderHero(PALETTES.dark, daysFrom([3]), 'Dec 7'), /synced Dec 7/)
})

test('renderHero paints the dark and light palettes with different backgrounds', () => {
  const days = daysFrom([3])
  const dark = renderHero(PALETTES.dark, days, 'Dec 7')
  const light = renderHero(PALETTES.light, days, 'Dec 7')
  assert.match(dark, new RegExp(PALETTES.dark.base))
  assert.doesNotMatch(light, new RegExp(PALETTES.dark.base))
})

test('renderHero turns off every animation when the reader asks for reduced motion', () => {
  assert.match(
    renderHero(PALETTES.dark, daysFrom([3]), 'Dec 7'),
    /@media \(prefers-reduced-motion: reduce\) \{ \* \{ animation: none !important; \} \}/,
  )
})
