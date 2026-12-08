import assert from 'node:assert/strict'
import { test } from 'node:test'

import { renderPlatform } from './platform.mjs'
import { PALETTES } from './svg.mjs'

test('renderPlatform titles the window in plain words', () => {
  assert.match(renderPlatform(PALETTES.dark, 'desktop'), /> How the platform works </)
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
