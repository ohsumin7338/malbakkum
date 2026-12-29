import { day } from './site'
import { tintOf } from './tint'
import { block, H, INK, sans, serif, W } from './sheet'

export type WayData = { title: string; readers: string[]; contexts: string[]; books: string[]; lines: string[]; sample: boolean; edition: string; synthetic: boolean }
/** 병풍 모양 한 장. 사람 칸과 책 칸이 번갈아 접힌다. */
export async function drawWay(d: WayData): Promise<Blob> {
  const all = [d.title, ...d.readers, ...d.books, ...d.lines, '말바꿈 연습 예문 에게 출처 GenRank.com 측정 주 0123456789'].join('')
  await Promise.all([serif(40), sans(28), sans(28, 600)].map(f => document.fonts.load(f, all))).catch(() => undefined)
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d')
  if (!c) throw new Error('canvas')
  c.fillStyle = '#F5F7F7'; c.fillRect(0, 0, W, H); c.fillStyle = INK
  block(c, d.title, 70, 44, W - 140, serif, 54, 2, 1.28)
  const top = 220, bottom = 1262, n = d.readers.length, bookH = d.readers.length > 4 ? 70 : 104, manH = (bottom - top - bookH * (n - 1)) / n, L = 0, R = W, E = 26
  let y = top
  const panel = (h: number, wideTop: boolean, fill: string, last = false) => {
    const a = wideTop ? 0 : E, b = wideTop && !last ? E : 0
    c.fillStyle = fill; c.beginPath(); c.moveTo(L + a, y); c.lineTo(R - a, y); c.lineTo(R - b, y + h); c.lineTo(L + b, y + h); c.closePath(); c.fill()
  }
  d.readers.forEach((r, i) => {
    panel(manH, true, tintOf(d.contexts[i]), i === n - 1)
    c.fillStyle = INK; c.font = sans(28, 600); c.fillText(`${r}에게`, L + 70, y + (n > 4 ? 40 : 52))
    c.fillStyle = INK; block(c, d.lines[i], L + 70, y + (n > 4 ? 48 : 66), R - L - 140, serif, n > 4 ? 32 : n > 3 ? 36 : n > 2 ? 42 : 52, n > 3 ? 2 : n > 2 ? 3 : 5, 1.36)
    y += manH
    if (i < n - 1) { panel(bookH, false, INK); c.fillStyle = '#FFFFFF'; block(c, d.books[i], L + 70, y + (n > 4 ? 16 : 26), R - L - 140, serif, n > 4 ? 32 : 40, 1); y += bookH }
  })
  c.fillStyle = '#555C65'; c.font = sans(24)
  c.fillText(d.synthetic ? '가상 테스트 자료이며 GenRank.com 실측이 아닙니다' : `출처: GenRank.com, ${day(d.edition)} 측정 주`, 70, 1312)
  c.textAlign = 'right'; c.font = sans(24, 600); c.fillText(d.sample ? '말바꿈 연습 예문' : '말바꿈', W - 70, 1312)
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/png'))
}
