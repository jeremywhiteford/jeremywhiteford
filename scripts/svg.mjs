export const PALETTES = {
  dark: {
    desk: '#121019', bar: '#1f1d2e', base: '#191724', text: '#e0def4', dim: '#908caa',
    a1: '#ebbcba', a2: '#c4a7e7', foam: '#9ccfd8', gold: '#f6c177', pine: '#31748f',
    inactive: '#403d52', cells: ['#26233a', '#21475a', '#31748f', '#5fa3b3', '#9ccfd8'],
  },
  light: {
    desk: '#f2e9e1', bar: '#fffaf3', base: '#faf4ed', text: '#575279', dim: '#797593',
    a1: '#d7827e', a2: '#907aa9', foam: '#56949f', gold: '#ea9d34', pine: '#286983',
    inactive: '#dfdad9', cells: ['#f2e9e1', '#c9dfe3', '#8fbcc4', '#56949f', '#286983'],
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
