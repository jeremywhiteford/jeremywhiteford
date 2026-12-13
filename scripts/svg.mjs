// My custom terminal theme in dark and light mode.
export const PALETTES = {
  dark: {
    desk: '#100b09', bar: '#32251c', base: '#1c1410', text: '#f0dfc2', dim: '#b49978',
    a1: '#e1b354', a2: '#ed9951', foam: '#77ad80', gold: '#ffd982', pine: '#bf7449',
    inactive: '#694321', cells: ['#32251c', '#694321', '#bf7449', '#e1b354', '#ffd982'],
  },
  light: {
    desk: '#edddc3', bar: '#f5e7cf', base: '#fff4dd', text: '#32251c', dim: '#745b47',
    a1: '#805409', a2: '#94451f', foam: '#306544', gold: '#784709', pine: '#694321',
    inactive: '#c9ad85', cells: ['#efdfc6', '#e6be78', '#cd8f43', '#a35a2d', '#694321'],
  },
}

export const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"
export const CHAR = 7.8
export const bold = 'font-weight="700"'

export const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export const text = (x, y, content, extra = '') => `<text x="${x}" y="${y}" ${extra}>${content}</text>`
export const span = (content, fill, extra = '') => `<tspan fill="${fill}" ${extra}>${esc(content)}</tspan>`

export const box = (x, y, w, h, fill, stroke) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="2" vector-effect="non-scaling-stroke"/>`

export const title = (p, x, y, label) =>
  `<rect x="${x + 12}" y="${y - 7}" width="${label.length * 7 + 16}" height="14" fill="${p.base}"/>` +
  text(x + 20, y + 4, span(` ${label} `, p.a1, bold), 'font-size="11"')

export const prompt = (p, cmd) => span('❯ ', p.foam, bold) + span(cmd, p.text)

export const svgOpen = (w, h, label, fontSize = 13) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" font-family="${FONT}" font-size="${fontSize}">`
