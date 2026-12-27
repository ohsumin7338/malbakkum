'use client'
import Link from 'next/link'
import { useState } from 'react'

export type Row = { id: string; path: string; book: string; a: string; b: string; at: string; bt: string; ah: string; bh: string; urls: [string, string, string] | null; lead: string }
/** 말해야 할 두 청중을 고르면 두 질문에 모두 나온 책을 찾는다. */
export default function Finder({ rows }: { rows: Row[] }) {
  const all = [...new Map(rows.flatMap(r => [[r.a, r.at], [r.b, r.bt]] as [string, string][]))].sort((x, y) => (x[1] < y[1] ? -1 : 1))
  const mates = (q: string) => all.filter(([s]) => rows.some(r => (r.a === q && r.b === s) || (r.b === q && r.a === s)))
  const [one, setOne] = useState(rows[0]?.a ?? ''), [two, setTwo] = useState(rows[0]?.b ?? '')
  const second = mates(one), pick = second.some(([s]) => s === two) ? two : second[0]?.[0] ?? ''
  const hit = rows.filter(r => (r.a === one && r.b === pick) || (r.b === one && r.a === pick))
  const select = (label: string, value: string, set: (v: string) => void, list: [string, string][]) => <label className="pick"><span>{label}</span><select value={value} onChange={e => set(e.target.value)}>{list.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</select></label>
  return (
    <div data-finder>
      <div className="picks">{select('첫 번째 사람이 한 질문', one, setOne, all)}{select('두 번째 사람이 한 질문', pick, setTwo, second)}</div>
      <p role="status" style={{ margin: '14px 0 6px' }}>두 질문에 모두 나온 책 {hit.length}권으로 연습할 수 있습니다.</p>
      <ul className="pairs">{hit.map(r => (
        <li key={r.id}><h3>{r.book}</h3><div className="qs"><span>{r.lead}</span><span className="note">첫 번째 {r.a === one ? r.ah : r.bh}, 두 번째 {r.a === one ? r.bh : r.ah}{r.urls && <>. 출처 GenRank.com 원본: <a href={r.urls[0]}>책</a>, <a href={r.urls[r.a === one ? 1 : 2]}>첫 질문</a>, <a href={r.urls[r.a === one ? 2 : 1]}>둘째 질문</a></>}</span></div><Link className="btn line go" href={r.path} aria-label={`${r.book} 연습하기`}>연습하기</Link></li>
      ))}</ul>
    </div>
  )
}
