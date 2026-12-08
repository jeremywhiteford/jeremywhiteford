import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'

import { LAYOUTS, levelFor, quartilesOf, renderHero, syncLabel } from './hero.mjs'
import { PALETTES } from './svg.mjs'

const daysFrom = (counts) =>
  new Map(counts.map((count, i) => [`2026-01-${String(i + 1).padStart(2, '0')}`, count]))

const render = (counts = [3]) => renderHero(PALETTES.dark, daysFrom(counts), 'Dec 7')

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

test('renderHero states the yearly total in its accessible label', () => {
  assert.match(render([1200, 34]), /aria-label="[^"]*1,234 contributions in the last 12 months/)
})

test('renderHero draws one calendar cell for each day', () => {
  assert.equal(render([0, 1, 2]).match(/class="day"/g).length, 3)
})

test('renderHero shows the date of the last sync', () => {
  assert.match(render(), /synced Dec 7/)
})

test('renderHero titles the three panes in plain words', () => {
  const svg = render()
  for (const title of ['About', 'Expertise', 'Activity']) assert.match(svg, new RegExp(`> ${title} <`))
})

test('renderHero paints the dark and light palettes with different backgrounds', () => {
  const light = renderHero(PALETTES.light, daysFrom([3]), 'Dec 7')
  assert.match(render(), new RegExp(PALETTES.dark.base))
  assert.doesNotMatch(light, new RegExp(PALETTES.dark.base))
})

test('syncLabel shows the sync time in UTC-6', () => {
  assert.equal(syncLabel(new Date('2026-12-08T01:05:00Z')), 'Dec 7, 19:05')
})

test('renderHero says the activity data is rebuilt every night', () => {
  assert.match(render(), /Live: rebuilt every night from all my GitHub accounts/)
})

test('renderHero stacks the panes in a narrow image for phones', () => {
  const svg = renderHero(PALETTES.dark, daysFrom([3]), 'Dec 7', LAYOUTS.mobile)
  assert.match(svg, /^<svg[^>]* width="420"/)
})

test('renderHero turns off every animation when the reader asks for reduced motion', () => {
  assert.match(render(), /@media \(prefers-reduced-motion: reduce\) \{ \* \{ animation: none !important; \} \}/)
})


test('the README introduction stays equivalent to the hero in every layout and palette', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const paragraphs = readme.split('### About\n\n')[1].split('\n\n### Selected achievements')[0].split('\n\n')
  assert.equal(paragraphs.length, 3)
  for (const palette of Object.values(PALETTES)) {
    for (const layout of Object.values(LAYOUTS)) {
      const svg = renderHero(palette, daysFrom([3]), 'Dec 7', layout)
      const label = /aria-label="([^"]*)"/.exec(svg)[1]
      const visibleText = [...svg.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((match) => match[1]).join(' ')
      for (const paragraph of paragraphs) {
        assert.ok(label.includes(paragraph), `Accessible label lacks: ${paragraph}`)
        assert.ok(visibleText.includes(paragraph), `Visible hero lacks: ${paragraph}`)
      }
    }
  }
})
