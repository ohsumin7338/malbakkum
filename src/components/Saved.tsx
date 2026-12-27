'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { parse, snapshot, store, subscribe } from '@/lib/saved'
import { playPath } from '@/lib/site'

export default function Saved() {
  const list = parse(useSyncExternalStore(subscribe, snapshot, () => null))
  if (!list.length) return null
  return (
    <section aria-labelledby="saved">
      <h2 id="saved" style={{ marginBottom: 16 }}>이 브라우저에 저장한 연습</h2>
      <ul className="pairs">{list.map(s => (
        <li key={s.id}>
          <h3>{s.book}</h3>
          <div className="qs">{[0, 1].map(i => <span key={i}><b>{'가나'[i]}</b> {s.revised[i] ?? s.first[i]}</span>)}</div>
          <div className="row"><Link className="btn line" href={playPath(s.edition, s.pairId)}>다시 연습하기</Link><button className="text" onClick={() => store(list.filter(x => x.id !== s.id))} aria-label={`${s.book} 연습 지우기`}>지우기</button></div>
        </li>
      ))}</ul>
    </section>
  )
}
