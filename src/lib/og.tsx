import 'server-only'
import fs from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import type { Edition, Pair } from '@/core/edition.mjs'
import { nameOf, type Way } from '@/core/way.mjs'
import { INK, tintOf } from './tint'
import { day, NAME, TAGLINE } from './site'

export const size = { width: 1200, height: 630 }
const font = (f: string) => fs.readFile(path.join(process.cwd(), 'assets/fonts', f))
// 줄바꿈용 보이지 않는 글자는 그림 글꼴에 없다.
const plain = (s: string) => s.replaceAll('\u2060', '')
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export async function card(o: { title: string; lines: [string, string][]; foot: string }) {
  const title = plain(o.title), foot = plain(o.foot), lines = o.lines.map(([k, v]) => [k, plain(v)] as const)
  const [serif, sans] = await Promise.all([font('Hahmlet-SemiBold.ttf'), font('IBMPlexSansKR-Medium.ttf')])
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F5F7F7', color: '#1D2128', padding: '56px 72px', fontFamily: 'sans' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'serif', fontSize: 34 }}>
        <svg width="46" height="46" viewBox="0 0 22 22"><path d="M1 4 8 7v12l-7-3z" fill="#F7A8B8" /><path d="M8 7l6-3v12l-6 3z" fill="#1D2128" /><path d="M14 4l7 3v12l-7-3z" fill="#93BDF0" /></svg>{NAME}
      </div>
      <div style={{ display: 'flex', fontFamily: 'serif', fontSize: title.length > 16 ? 58 : 72, lineHeight: 1.3, marginTop: 44, wordBreak: 'keep-all' }}>{cut(title, 48)}</div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', borderTop: '3px solid #1D2128' }}>
        {lines.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 28, padding: '20px 0', borderBottom: '1px solid #D3D9DB', fontSize: 32 }}>
            <div style={{ display: 'flex', width: 52, height: 52, alignItems: 'center', justifyContent: 'center', fontFamily: 'serif', fontSize: 30, border: '2px solid #1D2128', ...(k === '가' || k === '1' ? { background: '#1D2128', color: '#F5F7F7' } : {}) }}>{k}</div>{cut(v, 32)}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', marginTop: 24, fontSize: 24, color: '#555C65' }}>{foot}</div>
    </div>,
    { ...size, fonts: [{ name: 'serif', data: serif, weight: 600 }, { name: 'sans', data: sans, weight: 500 }] },
  )
}
/** 두 독자 사이에 책이 놓인 병풍 그림 */
export async function wayCard(title: string, way: Way | null, foot: string) {
  const [serif, sans] = await Promise.all([font('Hahmlet-SemiBold.ttf'), font('IBMPlexSansKR-Medium.ttf')])
  const cells = way ? way.readers.flatMap((r, i) => [{ t: nameOf(r), book: false, fill: tintOf(r.context) }, ...(way.stones[i] ? [{ t: way.stones[i].book.name, book: true, fill: INK }] : [])]) : []
  const w = cells.length ? 1200 / cells.length : 0
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F5F7F7', color: '#1D2128', padding: '52px 64px', fontFamily: 'sans' }}>
      <div style={{ display: 'flex', fontFamily: 'serif', fontSize: 60, lineHeight: 1.28, wordBreak: 'keep-all' }}>{cut(plain(title), 48)}</div>
      <div style={{ display: 'flex', position: 'relative', height: 270, marginTop: 'auto', marginLeft: -64, width: 1200, flexShrink: 0 }}>
        <svg width="1200" height="270" viewBox="0 0 1200 270" style={{ position: 'absolute', left: 0, top: 0 }}>{cells.map((c, i) => <path key={i} d={c.book ? `M${i * w} 22L${(i + 1) * w} 0V270L${i * w} 248Z` : `M${i * w} 0L${(i + 1) * w} 22V248L${i * w} 270Z`} fill={c.fill} />)}</svg>
        {cells.map((c, i) => <div key={i} style={{ display: 'flex', flexShrink: 0, width: w, height: 270, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: cells.length > 7 ? '0 8px' : cells.length > 5 ? '0 12px' : '0 18px', fontFamily: 'serif', fontSize: cells.length > 7 ? 21 : cells.length > 5 ? 26 : 34, lineHeight: 1.35, color: c.book ? '#F5F7F7' : '#1D2128', wordBreak: 'keep-all' }}>{cut(plain(c.t), 18)}</div>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', fontSize: 25, color: '#555C65' }}><span>말바꿈</span><span>{plain(foot)}</span></div>
    </div>,
    { ...size, fonts: [{ name: 'serif', data: serif, weight: 600 }, { name: 'sans', data: sans, weight: 500 }] },
  )
}
export const footOf = (e: Edition | null) => (!e ? TAGLINE : e.synthetic ? '가상 테스트 자료, 실측 아님' : `출처: GenRank.com, ${day(e.edition)} 측정 주`)
export const pairCard = (e: Edition, p: Pair, title = TAGLINE) => card({ title, lines: [['가', p.a.text], ['나', p.b.text]], foot: `${p.book.name}. ${footOf(e)}` })
