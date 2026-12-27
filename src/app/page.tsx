import type { Metadata } from 'next'
import Link from 'next/link'
import { Empty, Method, PairList } from '@/components/bits'
import Practice from '@/components/Practice'
import Saved from '@/components/Saved'
import { isNew, latest } from '@/lib/data'
import { SITE } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default function Home() {
  const e = latest()
  if (!e) return <Empty />
  const [first, ...rest] = e.pairs
  return (
    <main id="main" className="wrap">
      <Practice edition={e} pair={first} site={SITE} home />
      <div className="page" style={{ paddingTop: 72 }}>
        <Saved />
        {rest.length > 0 && (
          <section aria-labelledby="more">
            <h2 id="more" style={{ marginBottom: 16 }}>아는 책으로 바꾸기</h2>
            <PairList items={rest.slice(0, 6).map(pair => ({ edition: e, pair }))} fresh={isNew} />
            <p style={{ marginTop: 16 }}><Link href="/category/content-books">이번 주 문제 {e.pairs.length}개 모두 보기</Link></p>
          </section>
        )}
        <Method edition={e} pair={first} />
      </div>
    </main>
  )
}
