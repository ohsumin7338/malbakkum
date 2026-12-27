import type { Metadata } from 'next'
import Link from 'next/link'
import { Empty, Method } from '@/components/bits'
import Finder from '@/components/Finder'
import { FindingCard } from '@/components/Finding'
import css from '@/components/Finding.module.css'
import Practice from '@/components/Practice'
import Remind from '@/components/Remind'
import Saved from '@/components/Saved'
import Week from '@/components/Week'
import { byPower } from '@/core/finding.mjs'
import { latest, week } from '@/lib/data'
import { rowsOf } from '@/lib/rows'
import { playPath, SITE } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }
/** 한 시간마다 다시 그려 자정이 지나면 오늘의 문제가 바뀐다. */
export const revalidate = 3600

export default function Home() {
  const e = latest()
  if (!e) return <Empty />
  const days = week(e), first = days[0].pair, next = days[1]?.pair
  const others = byPower(e.pairs).filter(p => p.id !== first.id && p.book.id !== first.book.id).filter((p, i, a) => a.findIndex(x => x.book.id === p.book.id) === i).slice(0, 2)
  return (
    <main id="main" className="wrap">
      <Practice edition={e} pair={first} next={next ? { book: next.book.name, path: playPath(e.edition, next.id) } : null} site={SITE} home />
      <div className="page" style={{ paddingTop: 72 }}>
        {others.length > 0 && (
          <section aria-labelledby="found">
            <h2 id="found" style={{ marginBottom: 16 }}>AI마다 달랐던 추천</h2>
            <ul className={css.list}>{others.map(p => <FindingCard key={p.id} edition={e} pair={p} />)}</ul>
            <p style={{ marginTop: 16 }}><Link href="/findings">이번 주 발견 모두 보기</Link></p>
          </section>
        )}
        <section aria-labelledby="days">
          <h2 id="days" style={{ marginBottom: 6 }}>날마다 한 문제</h2>
          <p style={{ marginBottom: 16 }}>자정이 지나면 오늘의 책이 바뀝니다.</p>
          <Week slots={days.map(d => ({ date: d.date, label: d.label, book: d.pair.book.name, path: playPath(e.edition, d.pair.id) }))} />
          <div style={{ marginTop: 16 }}><Remind site={SITE} path="/" title="말바꿈 1분 연습" day={4} time="22:00" /></div>
        </section>
        <Saved />
        <section aria-labelledby="who">
          <h2 id="who" style={{ marginBottom: 6 }}>내가 말할 두 사람 고르기</h2>
          <p style={{ marginBottom: 16 }}>두 사람이 할 법한 질문을 고르면, 두 질문에 모두 나온 책을 찾아 드립니다.</p>
          <Finder rows={rowsOf(e)} />
        </section>
        <Method edition={e} pair={first} />
      </div>
    </main>
  )
}
