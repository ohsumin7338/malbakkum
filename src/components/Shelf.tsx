'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import type { Spine } from '@/lib/data'
import { onShelf, parseShelf, shelfRaw } from '@/lib/shelf'
import css from './Shelf.module.css'

/** 내 책장. 두 사람 사이를 건너면 그 길에 놓였던 책이 꽂힌다. */
export default function Shelf({ books }: { books: Spine[] }) {
  const have = parseShelf(useSyncExternalStore(onShelf, shelfRaw, () => null)), n = books.filter(b => have[b.id]).length, next = books.find(b => !have[b.id])
  return (
    <section id="shelf" aria-labelledby="mine" className={css.box} data-shelf={n}>
      <h2 id="mine">내 책장, {books.length}권 중 {n}권</h2>
      <p>두 사람 사이를 끝까지 건너면 그 길에 놓였던 책이 꽂힙니다. 빈자리를 누르면 그 책을 건너는 길로 갑니다.</p>
      <ol className={css.shelf}>{books.map((b, i) => (
        <li key={b.id} style={{ '--c': b.tint, '--h': `${b.name.length > 9 ? 200 : 148 + (i * 37) % 56}px` } as React.CSSProperties} data-have={have[b.id] ? '' : undefined}><Link href={b.path} aria-label={`${b.name}, ${have[b.id] ? '꽂힌 책' : '아직 빈자리'}`}><span data-long={b.name.length > 9 ? '' : undefined}>{b.name}</span></Link></li>
      ))}</ol>
      <p role="status">{!next ? '이번 판의 책을 모두 꽂았습니다. 새 측정 판이 나오면 새 자리가 생깁니다.' : n ? <>다음 자리는 <Link href={next.path}>『{next.name}』</Link>입니다.</> : '아직 비어 있습니다. 오늘의 두 사람을 건너면 첫 책이 꽂힙니다.'}</p>
    </section>
  )
}
