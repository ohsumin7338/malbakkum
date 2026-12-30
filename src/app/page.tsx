import type { Metadata } from 'next'
import Link from 'next/link'
import { Empty, Method, Source } from '@/components/bits'
import Fresh from '@/components/Fresh'
import Kept from '@/components/Kept'
import Never from '@/components/Never'
import Stage from '@/components/Stage'
import Week from '@/components/Week'
import { person } from '@/core/crowd.mjs'
import { days, forStage, latest, starter } from '@/lib/data'
import { bookPath, shortDay } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }
/** 한 시간마다 다시 그려 자정이 지나면 오늘의 책이 바뀐다. */
export const revalidate = 3600
export default function Home() {
  const e = latest(), week = days(); if (!e || !week.length) return <Empty />
  const b = week[0].book
  return (
    <main id="main">
      <Stage key={b.slug} book={forStage(b, e)} first={starter(b)} week={e.edition} intros={e.intros} never={e.never} when={`${shortDay(week[0].date)}의 책.`} />
      <div className="wrap page">
        <div style={{ marginTop: -8 }}><Source e={e} /><Fresh edition={e.edition} /></div>
        <Kept week={e.edition} />
        <Never intros={e.intros} never={e.never} words={['울었다', '밑줄', '졸았다', '지하철', '우리 할머니', '냉장고', '반납']} link />
        <section aria-labelledby="week">
          <h2 id="week" style={{ marginBottom: 8 }}>자정마다 다른 책이 무대에 오릅니다</h2>
          <p style={{ marginBottom: 20 }}>매주 새로 측정하면 관객이 바뀝니다. 지난주에 새로웠던 말이 이번 주에는 흔한 말이 될 수 있습니다.</p>
          <Week slots={week.map((d, i) => ({ date: d.date, label: d.label, name: d.book.name, path: i ? bookPath(d.book.slug) : '/', face: person((i * 5 + 1) % 24, i === 0) }))} />
          <p style={{ marginTop: 20 }}><Link className="btn lamp" href="/books">내가 소개할 책 찾기</Link></p>
        </section>
        <Method e={e} />
      </div>
    </main>
  )
}
