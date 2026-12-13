import assert from 'node:assert/strict'
import { test } from 'node:test'

import { renderPlatform } from './platform.mjs'
import { PALETTES } from './svg.mjs'

test('renderPlatform titles the window in plain words', () => {
  assert.match(renderPlatform(PALETTES.dark, 'desktop'), /> Multi-site architecture </)
})

test('renderPlatform draws the repo as a tree', () => {
  assert.match(renderPlatform(PALETTES.dark, 'desktop'), /├── <\/tspan><tspan[^>]*>apps\//)
})

test('renderPlatform makes a narrow image for phones', () => {
  assert.match(renderPlatform(PALETTES.light, 'mobile'), /^<svg[^>]* width="420"/)
})

test('renderPlatform does not say how many clients there are', () => {
  for (const size of ['desktop', 'mobile']) assert.doesNotMatch(renderPlatform(PALETTES.dark, size), /\d+ client/)
})

test('the architecture diagram describes site isolation in both layouts', () => {
  for (const palette of Object.values(PALETTES)) {
    for (const layout of ['desktop', 'mobile']) {
      const svg = renderPlatform(palette, layout)
      assert.match(svg, /tree site-platform -L 2/)
      assert.match(svg, /aria-label="[^"]*deploy each site separately/)
    }
  }
})
