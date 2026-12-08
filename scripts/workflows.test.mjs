import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const WORKFLOW_DIR = new URL('../.github/workflows/', import.meta.url)
const PINNED_ACTION = /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/

const actionReferences = () =>
  readdirSync(WORKFLOW_DIR)
    .filter((name) => name.endsWith('.yml'))
    .flatMap((name) =>
      [...readFileSync(new URL(name, WORKFLOW_DIR), 'utf8').matchAll(/uses:\s*(\S+)/g)].map((match) => ({
        name,
        action: match[1],
      })),
    )

test('every workflow pins each action to a full commit SHA', () => {
  for (const { name, action } of actionReferences()) {
    assert.match(action, PINNED_ACTION, `${name} uses an unpinned action: ${action}`)
  }
})

test('Dependabot keeps the pinned actions up to date with Conventional Commits titles', () => {
  const config = readFileSync(new URL('../.github/dependabot.yml', import.meta.url), 'utf8')
  assert.match(config, /package-ecosystem: github-actions/)
  assert.match(config, /prefix: ci/)
  assert.match(config, /include: scope/)
})
