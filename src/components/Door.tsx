'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { bookPath } from '@/lib/site'
import css from './Door.module.css'
/** 첫 화면에서 할 일은 하나, 책을 고르는 것이다. */
export default function Door({ all, picks }: { all: { slug: string; name: string }[]; picks: { slug: string; name: string }[] }) {
  const [q, setQ] = useState(''), go = useRouter(), k = q.replaceAll(' ', '').toLowerCase(), hit = k ? all.filter(b => b.name.replaceAll(' ', '').toLowerCase().includes(k)).slice(0, 6) : picks
  return (
    <form className={css.door} data-door onSubmit={e => { e.preventDefault(); if (hit[0]) go.push(bookPath(hit[0].slug)) }}>
      <label htmlFor="book">어떤 책을 소개하나요?</label>
      <input id="book" type="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder="책 제목" />
      {hit.length ? <ul aria-label={k ? '찾은 책' : '바로 고르기'}>{hit.map(b => <li key={b.slug}><Link href={bookPath(b.slug)}>{b.name}</Link></li>)}</ul> : <p role="status">그 책은 AI가 소개한 답이 12편보다 적어 아직 객석이 없습니다. <Link href="/books">열려 있는 책 보기</Link></p>}
    </form>
  )
}
