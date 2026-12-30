import fs from 'node:fs'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { hall, INK, LAMP } from '@/core/crowd.mjs'

export const size = { width: 1200, height: 630 }, contentType = 'image/png'
const font = () => fs.readFileSync(path.join(process.cwd(), 'assets/fonts/BagelFatOne-Regular.ttf'))
/** 공유 그림: 잠든 객석과 한마디. awake에 든 자리만 불이 켜진다. */
export function poster({ top, title, awake, foot }: { top: string; title: string; awake: number[]; foot: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="500" viewBox="0 0 1200 500">${hall({ on: i => awake.includes(i), n: 18, cols: 6, w: 1200, h: 520, gap: 96 })}</svg>`
  const len = title.length
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#211E2E', color: '#FFF6E2', fontFamily: 'Bagel', position: 'relative' }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- 그림 생성기 안에서 쓰는 태그 */}
      <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} width={1200} height={500} style={{ position: 'absolute', left: 0, bottom: 0 }} />
      <div style={{ display: 'flex', flexDirection: 'column', padding: '26px 44px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, color: LAMP }}><span>{top}</span><span style={{ color: '#CFC8DC' }}>{foot}</span></div>
        <div style={{ display: 'flex', fontSize: len > 26 ? 54 : len > 18 ? 66 : 104, lineHeight: 1.22, letterSpacing: '-0.02em', marginTop: 8, textShadow: `0 3px 0 ${INK}`, wordBreak: 'keep-all' }}>{title}</div>
      </div>
    </div>, { ...size, fonts: [{ name: 'Bagel', data: font(), weight: 400 }] })
}
