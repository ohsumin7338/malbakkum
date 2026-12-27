import 'server-only'
import fs from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import type { Edition, Pair } from '@/core/edition.mjs'
import { nameOf, type Way } from '@/core/way.mjs'
import { day, NAME, TAGLINE } from './site'

export const size = { width: 1200, height: 630 }
const font = (f: string) => fs.readFile(path.join(process.cwd(), 'assets/fonts', f))
// 줄바꿈용 보이지 않는 글자는 그림 글꼴에 없다.
const plain = (s: string) => s.replaceAll('\u2060', '')
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

export async function card(o: { title: string; lines: [string, string][]; foot: string }) {
  const title = plain(o.title), foot = plain(o.foot), lines = o.lines.map(([k, v]) => [k, plain(v)] as const)
  const [serif, sans] = await Promise.all([font('NanumMyeongjo-ExtraBold.ttf'), font('IBMPlexSansKR-Medium.ttf')])
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F8F5EC', color: '#192B26', padding: '56px 72px', fontFamily: 'sans' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'serif', fontSize: 34 }}>
        <svg width="40" height="40" viewBox="0 0 22 22"><path d="M1 3h13v6H1zM8 13h13v6H8z" fill="#192B26" /><path d="M8 13 14 9V3l-6 4z" fill="#B13621" /></svg>{NAME}
      </div>
      <div style={{ display: 'flex', fontFamily: 'serif', fontSize: title.length > 16 ? 58 : 72, lineHeight: 1.3, marginTop: 44, wordBreak: 'keep-all' }}>{cut(title, 48)}</div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', borderTop: '3px solid #192B26' }}>
        {lines.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 28, padding: '20px 0', borderBottom: '1px solid #C9C6B8', fontSize: 32 }}>
            <div style={{ display: 'flex', width: 52, height: 52, alignItems: 'center', justifyContent: 'center', fontFamily: 'serif', fontSize: 30, border: '2px solid #192B26', ...(k === '가' || k === '1' ? { background: '#192B26', color: '#F8F5EC' } : {}) }}>{k}</div>{cut(v, 32)}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', marginTop: 24, fontSize: 24, color: '#55635D' }}>{foot}</div>
    </div>,
    { ...size, fonts: [{ name: 'serif', data: serif, weight: 800 }, { name: 'sans', data: sans, weight: 500 }] },
  )
}
/** 두 독자 사이에 책이 놓인 병풍 그림 */
export async function wayCard(title: string, way: Way | null, foot: string) {
  const [serif, sans] = await Promise.all([font('NanumMyeongjo-ExtraBold.ttf'), font('IBMPlexSansKR-Medium.ttf')])
  const cells = way ? way.readers.flatMap((r, i) => [{ t: nameOf(r), book: false }, ...(way.stones[i] ? [{ t: way.stones[i].book.name, book: true }] : [])]) : []
  const w = cells.length ? 1072 / cells.length : 0
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#E9E4D4', color: '#192B26', padding: '52px 64px', fontFamily: 'sans' }}>
      <div style={{ display: 'flex', fontFamily: 'serif', fontSize: 60, lineHeight: 1.28, wordBreak: 'keep-all' }}>{cut(plain(title), 48)}</div>
      <div style={{ display: 'flex', position: 'relative', height: 270, marginTop: 'auto' }}>
        <svg width="1072" height="270" viewBox="0 0 1072 270" style={{ position: 'absolute', left: 0, top: 0 }}>{cells.map((c, i) => <path key={i} d={c.book ? `M${i * w} 22L${(i + 1) * w} 0V270L${i * w} 248Z` : `M${i * w} 0L${(i + 1) * w} 22V248L${i * w} 270Z`} fill={c.book ? '#192B26' : '#FFFDF6'} />)}</svg>
        {cells.map((c, i) => <div key={i} style={{ display: 'flex', width: w, height: 270, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 18px', fontFamily: 'serif', fontSize: 34, lineHeight: 1.35, color: c.book ? '#F8F5EC' : '#192B26', wordBreak: 'keep-all' }}>{cut(plain(c.t), 18)}</div>)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', fontSize: 25, color: '#4A5751' }}><span>말바꿈</span><span>{plain(foot)}</span></div>
    </div>,
    { ...size, fonts: [{ name: 'serif', data: serif, weight: 800 }, { name: 'sans', data: sans, weight: 500 }] },
  )
}
export const footOf = (e: Edition | null) => (!e ? TAGLINE : e.synthetic ? '가상 테스트 자료, 실측 아님' : `출처: GenRank.com, ${day(e.edition)} 측정 주`)
export const pairCard = (e: Edition, p: Pair, title = TAGLINE) => card({ title, lines: [['가', p.a.text], ['나', p.b.text]], foot: `${p.book.name}. ${footOf(e)}` })
