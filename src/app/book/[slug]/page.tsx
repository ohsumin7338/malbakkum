import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PairList, Source } from '@/components/bits'
import { Seats } from '@/components/Finding'
import { findingOf } from '@/core/finding.mjs'
import { bookSlugs, decode, isNew, pairsOfBook } from '@/lib/data'
import { bookPath, genrank } from '@/lib/site'

type P = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => bookSlugs().map(slug => ({ slug }))
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = decode((await params).slug), items = pairsOfBook(slug)
  if (!items.length) return {}
  const { pair: p } = items[0], title = `『${p.book.name}』, 누구에게 어떻게 소개할까`
  const description = `『${p.book.name}』이 함께 나온 독서 질문으로 첫 문장을 바꿔 보는 연습입니다. “${p.a.text}”에는 ${p.a.hits}/${p.a.n}회, “${p.b.text}”에는 ${p.b.hits}/${p.b.n}회 언급됐습니다.`
  return { title, description, alternates: { canonical: bookPath(slug) }, openGraph: { title, description, url: bookPath(slug) } }
}
export default async function Book({ params }: P) {
  const slug = decode((await params).slug), items = pairsOfBook(slug)
  if (!items.length) notFound()
  const { book } = items[0].pair, e = items[0].edition
  const seen = new Map(items.filter(i => i.edition === e).flatMap(({ pair: p }) => [p.a, p.b]).map(s => [s.slug, s]))
  return (
    <main id="main" className="wrap page">
      <div>
        <h1>{book.name}</h1>
        <p className="lead">{findingOf(items[0].pair).lead}. 같은 책이 서로 다른 질문의 답에 나왔습니다. 질문한 사람이 다르면 첫 문장도 달라져야 합니다.</p>
      </div>
      <section aria-labelledby="asked">
        <h2 id="asked" style={{ marginBottom: 12 }}>이 책이 나온 질문</h2>
        <ul className="pairs">{[...seen.values()].map(s => (
          <li key={s.slug} style={{ gridTemplateColumns: '1fr auto' }}><span>{e.synthetic ? s.text : <a href={genrank.question(s.slug)}>{s.text}</a>}</span><span>{s.n}번 중 {s.hits}번 언급</span></li>
        ))}</ul>
        <div style={{ marginTop: 20 }}><Seats pair={items[0].pair} synthetic={e.synthetic} /></div>
        <div style={{ marginTop: 12 }}><Source edition={e} />{!e.synthetic && <p className="note"><a href={genrank.book(book.slug)}>GenRank.com에서 이 책 보기</a></p>}</div>
      </section>
      <section aria-labelledby="play"><h2 id="play" style={{ marginBottom: 16 }}>이 책으로 연습하기</h2><PairList items={items} fresh={isNew} /></section>
    </main>
  )
}
