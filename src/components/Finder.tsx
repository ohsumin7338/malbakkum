'use client'
import Link from 'next/link'
import { useState } from 'react'
import { bookPath } from '@/lib/site'
export type Row = { slug: string; name: string; n: number; word: string; hit: number; of: number }
export default function Finder({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState(''), k = q.replaceAll(' ', '').toLowerCase(), hit = rows.filter(r => r.name.replaceAll(' ', '').toLowerCase().includes(k))
  return (
    <div data-finder>
      <input className="find" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="소개할 책 제목" aria-label="소개할 책 제목" />
      <p role="status" className="note" style={{ margin: '12px 0 4px' }}>{hit.length ? `${hit.length}권의 객석이 열려 있습니다.` : '그 책은 AI가 소개한 답이 12편보다 적어 아직 객석을 못 채웠습니다. 다른 제목으로 찾아보세요.'}</p>
      <ul className="list">{hit.map(r => <li key={r.slug}><h3><Link href={bookPath(r.slug)}>{r.name}</Link></h3><span className="n">{r.of}명 중 {r.hit}명</span><p>‘{r.word}’ 한마디에 잠드는 자리. AI의 소개 {r.n}편.</p></li>)}</ul>
    </div>
  )
}
