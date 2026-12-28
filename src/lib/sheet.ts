import { day } from './site'
export type SheetData = { book: string; questions: [string, string]; first: [string, string]; revised: [string | null, string | null]; clue: string | null; edition: string; from: string; to: string; synthetic: boolean; sample: boolean }

export const W = 1080, H = 1350, X = 84
export const INK = '#1D2128', SOFT = '#555C65', RED = '#B4233C'
export const serif = (px: number, w = 600) => `${w} ${px}px "Hahmlet", serif`
export const sans = (px: number, w = 400) => `${w} ${px}px "IBM Plex Sans KR", sans-serif`

function wrap(c: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (c.measureText(next).width <= width) { line = next; continue }
    if (line) out.push(line)
    line = ''
    for (const ch of word) { if (c.measureText(line + ch).width > width) { out.push(line); line = '' } line += ch }
  }
  return line ? [...out, line] : out
}
/** 정한 줄 수 안에 들어갈 때까지 글자를 줄인다. 그래도 넘치면 말줄임표를 붙인다. */
export function block(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, font: (px: number) => string, px: number, lines: number, lead = 1.45) {
  let rows: string[] = []
  for (; ; px -= 2) { c.font = font(px); rows = wrap(c, text, width); if (rows.length <= lines || px <= 24) break }
  if (rows.length > lines) { rows = rows.slice(0, lines); rows[lines - 1] = rows[lines - 1].slice(0, -1) + '…' }
  rows.forEach((r, i) => c.fillText(r, x, y + px + i * px * lead))
  return y + px + (rows.length - 1) * px * lead + px * .4
}

export async function drawSheet(d: SheetData): Promise<Blob> {
  const all = [d.book, ...d.questions, ...d.first, ...d.revised, d.clue, '말바꿈 연습지 가나 첫 문장 고친 문장 듣는 사람이 고른 말 출처 측정 주 집계 0123456789'].filter(Boolean).join('')
  await Promise.all([serif(40), serif(40, 400), sans(28), sans(28, 600)].map(f => document.fonts.load(f, all))).catch(() => undefined)
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d')
  if (!c) throw new Error('canvas')
  c.fillStyle = '#F5F7F7'; c.fillRect(0, 0, W, H)
  c.fillStyle = INK
  c.save(); c.translate(X, 68); c.scale(1.9, 1.9)
  for (const [d2, f] of [['M1 4 8 7v12l-7-3z', '#F7A8B8'], ['M8 7l6-3v12l-6 3z', INK], ['M14 4l7 3v12l-7-3z', '#93BDF0']]) { c.fillStyle = f; c.fill(new Path2D(d2)) }; c.restore()
  c.fillStyle = INK; c.font = serif(32); c.fillText('말바꿈 연습지', X + 58, 100)
  if (d.sample) { c.font = sans(26, 600); c.fillStyle = RED; c.textAlign = 'right'; c.fillText('연습 예문', W - X, 98); c.textAlign = 'left'; c.fillStyle = INK }
  block(c, d.book, X, 132, W - X * 2, serif, 68, 2, 1.25)
  const tops = [340, 740]
  tops.forEach((top, i) => {
    c.fillStyle = INK; c.fillRect(X, top, W - X * 2, 3)
    c.strokeStyle = INK; c.lineWidth = 3
    if (i === 0) c.fillRect(X, top + 30, 60, 60); else c.strokeRect(X + 1.5, top + 31.5, 57, 57)
    c.fillStyle = i === 0 ? '#F5F7F7' : INK; c.font = serif(34); c.textAlign = 'center'; c.fillText('가나'[i], X + 30, top + 72); c.textAlign = 'left'
    const tx = X + 92, tw = W - X - tx
    c.fillStyle = SOFT; const qEnd = block(c, d.questions[i], tx, top + 24, tw, px => sans(px), 28, 2, 1.4)
    const now = d.revised[i] ?? d.first[i], changed = d.revised[i] !== null && d.revised[i] !== d.first[i]
    c.fillStyle = INK; const end = block(c, now, tx, Math.max(qEnd + 14, top + 96), tw, serif, 46, changed ? 3 : 4)
    if (changed) {
      c.font = sans(24, 600); c.fillStyle = RED; c.fillText('처음 쓴 문장', tx, Math.max(end + 34, top + 318))
      c.fillStyle = SOFT; block(c, d.first[i], tx + 156, Math.max(end + 34, top + 318) - 24, tw - 156, px => sans(px), 24, 2, 1.35)
    }
  })
  c.fillStyle = INK; c.fillRect(X, 1140, W - X * 2, 3)
  c.font = sans(28, 600); c.fillText(d.clue ? `듣는 사람이 고른 말: ${d.clue}` : '듣는 사람이 고른 말:', X, 1194)
  c.fillStyle = SOFT; c.font = sans(24)
  if (d.synthetic) c.fillText('가상 테스트 자료이며 GenRank.com 실측이 아닙니다', X, 1262)
  else { c.fillText(`출처: GenRank.com, ${day(d.edition)} 측정 주`, X, 1256); c.fillText(`${day(d.from)} 주부터 ${day(d.to)} 주까지 집계`, X, 1292) }
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/png'))
}
