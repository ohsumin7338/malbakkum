import { hall, LAMP, NIGHT } from '@/core/crowd.mjs'
/** 객석과 내 대본을 한 장으로. 브라우저에서 그린다. */
export async function drawSheet({ name, lines, awake, of, week }: { name: string; lines: string[]; awake: boolean[]; of: number; week: string }) {
  await Promise.all([document.fonts.load('60px "Bagel Fat One"', `${name}명중깨어있습니다0123456789 `), document.fonts.load('600 34px "IBM Plex Sans KR"', lines.join(''))])
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = W; c.height = H
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="560" viewBox="0 0 1080 560">${hall({ on: i => !!awake[i], n: of, cols: 6, w: 1080, h: 690 })}</svg>`
  const im = new Image(); im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await im.decode()
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 210)
  g.textBaseline = 'top'; g.fillStyle = LAMP; g.font = '400 66px "Bagel Fat One"'; g.fillText(`${of}명 중 ${awake.filter(Boolean).length}명이 깨어 있습니다`, 60, 56)
  g.fillStyle = '#E9E3F2'; g.font = '600 34px "IBM Plex Sans KR"'; g.fillText(`『${name}』 30초 소개`, 62, 144)
  g.fillStyle = '#FFF9EA'; g.fillRect(48, 770, W - 96, 500); g.fillStyle = '#17151F'
  const wrap = (px: number) => { g.font = `600 ${px}px "IBM Plex Sans KR"`; return lines.flatMap(l => { const out: string[] = []; let cur = ''; for (const w of l.split(' ')) { if (cur && g.measureText(`${cur} ${w}`).width > W - 200) { out.push(cur); cur = w } else cur = cur ? `${cur} ${w}` : w } return [...out, cur] }) }
  let px = 42, rows = wrap(px); while (rows.length * px * 1.5 > 430 && px > 20) rows = wrap(px -= 2)
  rows.forEach((r, i) => g.fillText(r, 92, 806 + i * px * 1.5))
  g.fillStyle = '#B9B1C9'; g.font = '400 24px "IBM Plex Sans KR"'; g.fillText(`출처: GenRank.com, ${week} 측정 주. 관객 한 명은 AI의 소개 한 편입니다.`, 48, 1296)
  g.textAlign = 'right'; g.fillText('말바꿈', W - 48, 1296)
  const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png')); if (!blob) throw new Error('png'); return blob
}
