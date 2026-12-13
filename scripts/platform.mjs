import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { CHAR, PALETTES, bold, box, prompt, span, svgOpen, text, title } from './svg.mjs'

const SIZES = {
  desktop: { W: 840, noteX: 330, stacked: false },
  mobile: { W: 420, noteX: 0, stacked: true },
}

const GAP = 10
const PAD = 18
const LINE = 19

const SESSION = [
  ['cmd', 'tree site-platform -L 2'],
  ['tree', 'site-platform/', 'one codebase for every client'],
  ['tree', '├── apps/', ''],
  ['tree', '│   ├── client sites', 'one Next.js + Payload CMS app each'],
  ['tree', '│   ├── admin', 'one dashboard across every site'],
  ['tree', '│   ├── docs', 'help site for clients'],
  ['tree', '│   └── template', 'start point for a new client'],
  ['tree', '├── packages/ (27)', 'shared blocks, UI, SEO, email, AI'],
  ['tree', '└── .github/workflows/ (24)', 'tests, deploys, backups, releases'],
  ['gap'],
  ['cmd', 'deploy --client <name>'],
  ['tree', 'each client site', ''],
  ['tree', '├─▶ own Cloudflare Worker', 'the site runs here'],
  ['tree', '├─▶ own D1 database', 'content stays separate'],
  ['tree', '├─▶ own R2 bucket', 'files and images'],
  ['tree', '└─▶ own MCP server', '17 tools for Claude, ChatGPT or Grok'],
  ['gap'],
  ['cmd', 'cat architecture.md'],
  ['info', 'I share UI and email code across sites.'],
  ['info', 'I keep each site’s data and files separate.'],
  ['info', 'I can deploy one site at a time.'],
]

const treeRow = (p, size, x, y, branch, note) => {
  const [lead, rest] = splitBranch(branch)
  const branchText = text(x, y, span(lead, p.dim) + span(rest, rest.endsWith('/') ? p.a2 : p.text, rest.endsWith('/') ? bold : ''))
  if (!note) return { svg: branchText, lines: 1 }
  if (!size.stacked) return { svg: branchText + text(x + size.noteX, y, span(`# ${note}`, p.dim)), lines: 1 }
  const indent = x + (lead.length + 2) * CHAR
  return { svg: branchText + text(indent, y + LINE, span(`# ${note}`, p.dim)), lines: 2 }
}

const splitBranch = (branch) => {
  const match = /^([│├└─▶ ]*)(.*)$/u.exec(branch)
  return [keepSpaces(match[1]), match[2]]
}

const keepSpaces = (s) => s.replaceAll(' ', ' ')

const row = (p, size, x, y, [kind, a, b]) => {
  if (kind === 'cmd') return { svg: text(x, y, prompt(p, a)), lines: 1 }
  if (kind === 'tree') return treeRow(p, size, x, y, a, b)
  return { svg: text(x, y, span('ℹ ', p.foam, bold) + span(a, p.foam)), lines: 1 }
}

const SUMMARY = 'I built a platform for multiple client sites in one codebase. Each site has its own Next.js and Payload CMS app, Cloudflare Worker, D1 database, R2 bucket and MCP server. The sites share 27 packages for features including UI, SEO and email. I manage them from one dashboard and deploy each site separately.'

export function renderPlatform(p, sizeName) {
  const size = SIZES[sizeName]
  const x = GAP + PAD
  let y = GAP + 34
  const rows = SESSION.map((entry) => {
    if (entry[0] === 'gap') { y += 12; return '' }
    const { svg, lines } = row(p, size, x, y, entry)
    y += lines * LINE
    return svg
  })
  const H = y + GAP
  return [
    svgOpen(size.W, H, SUMMARY, 13),
    `<rect width="${size.W}" height="${H}" fill="${p.desk}"/>`,
    box(GAP, GAP + 6, size.W - 2 * GAP, H - 2 * GAP - 6, p.base, p.inactive),
    title(p, GAP, GAP + 6, 'Multi-site architecture'),
    rows.join('\n'),
    '</svg>',
  ].join('\n')
}

async function main() {
  const outDir = fileURLToPath(new URL('../assets/', import.meta.url))
  const files = Object.entries(PALETTES).flatMap(([name, p]) => [
    writeFile(`${outDir}platform-${name}.svg`, renderPlatform(p, 'desktop')),
    writeFile(`${outDir}platform-${name}-mobile.svg`, renderPlatform(p, 'mobile')),
  ])
  await Promise.all(files)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
