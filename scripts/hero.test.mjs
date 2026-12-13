import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'

import { INTRO, LAYOUTS, levelFor, quartilesOf, renderHero, syncLabel } from './hero.mjs'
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
  for (const title of ['About', 'Expertise', 'Activity · rebuilt nightly']) assert.match(svg, new RegExp(`> ${title} <`))
})

test('renderHero paints the dark and light palettes with different backgrounds', () => {
  const light = renderHero(PALETTES.light, daysFrom([3]), 'Dec 7')
  assert.match(render(), new RegExp(PALETTES.dark.base))
  assert.doesNotMatch(light, new RegExp(PALETTES.dark.base))
})

test('syncLabel shows the sync time in UTC-6', () => {
  assert.equal(syncLabel(new Date('2026-12-08T01:05:00Z')), 'Dec 7, 19:05')
})

test('renderHero says the activity data comes from all accounts and is rebuilt every night', () => {
  assert.match(render(), /across all my GitHub accounts, rebuilt every night/)
})

test('renderHero stacks the panes in a narrow image for phones', () => {
  const svg = renderHero(PALETTES.dark, daysFrom([3]), 'Dec 7', LAYOUTS.mobile)
  assert.match(svg, /^<svg[^>]* width="420"/)
})

test('renderHero turns off every animation when the reader asks for reduced motion', () => {
  assert.match(render(), /@media \(prefers-reduced-motion: reduce\) \{ \* \{ animation: none !important; \} \}/)
})


test('renderHero spans the activity pane across the full width', () => {
  assert.match(render(), /<rect x="10" y="\d+" width="820" height="\d+" rx="4" fill="[^"]+" stroke=/)
})

test('the README alt text and the hero both carry the full introduction', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const alt = /<img src="[^"]*hero-light\.svg[^"]*"[^>]*alt="([^"]*)"/.exec(readme)[1]
  for (const palette of Object.values(PALETTES)) {
    for (const layout of Object.values(LAYOUTS)) {
      const svg = renderHero(palette, daysFrom([3]), 'Dec 7', layout)
      const label = /aria-label="([^"]*)"/.exec(svg)[1]
      const visibleText = [...svg.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((match) => match[1]).join(' ')
      for (const paragraph of INTRO) {
        assert.ok(alt.includes(paragraph), `README alt text lacks: ${paragraph}`)
        assert.ok(label.includes(paragraph), `Accessible label lacks: ${paragraph}`)
        assert.ok(visibleText.includes(paragraph), `Visible hero lacks: ${paragraph}`)
      }
    }
  }
})

test('the README never combines a width query with a colour scheme query', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const mediaQueries = [...readme.matchAll(/media="([^"]*)"/g)].map((match) => match[1])
  for (const query of mediaQueries) {
    assert.doesNotMatch(query, /prefers-color-scheme/, `GitHub rewrites this query: ${query}`)
  }
})

test('the README wraps every dark and light picture in a link that GitHub hides by theme', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  for (const name of ['hero', 'platform']) {
    for (const theme of ['dark', 'light']) {
      const link = `<a href="[^"]*${name}-${theme}\\.svg#gh-${theme}-mode-only">\\n<picture>`
      assert.match(readme, new RegExp(link))
    }
  }
})

test('renderHero names no AI products or tools that Jeremy does not use', () => {
  assert.doesNotMatch(render(), /Claude|Codex|CodeRabbit|Figma/)
})

test('renderHero says the expertise list is a sample', () => {
  assert.match(render(), /I learn the stack each team uses/)
})

test('renderHero shows the former VP role under the name', () => {
  assert.match(render(), />Former VP of Digital Experience</)
})

test('renderHero calls the VPAT work reporting', () => {
  const svg = render()
  assert.match(svg, /VPAT reporting/)
  assert.doesNotMatch(svg, /VPAT compliance/)
})

test('renderHero stretches the calendar across the full width of the activity pane', () => {
  const days = new Map(Array.from({ length: 365 }, (_, i) => [new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10), i % 5]))
  for (const layout of Object.values(LAYOUTS)) {
    const svg = renderHero(PALETTES.dark, days, 'Dec 7', layout)
    const right = Math.max(...[...svg.matchAll(/<rect class="day" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map(([, x, w]) => Number(x) + Number(w)))
    const edge = layout.activity.x + layout.activity.w - layout.pad
    assert.ok(Math.abs(edge - right) < 4, `calendar ends at ${right}, pane content ends at ${edge}`)
  }
})

test('renderHero lists each skill once', () => {
  const svg = render()
  assert.equal(svg.match(/>Code review</g), null)
})

test('the activity pane describes upstream work without a fixed PR count', () => {
  for (const layout of Object.values(LAYOUTS)) {
    const svg = renderHero(PALETTES.dark, daysFrom([2]), 'Dec 7', layout)
    assert.match(svg, />Upstream merges</)
    assert.match(svg, /aria-label="[^"]*merged my contributions/)
    assert.doesNotMatch(svg, /\d+ merged pull requests/)
  }
})
