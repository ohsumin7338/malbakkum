import type { Metadata } from 'next'
import { Empty, Method, PairList, Source } from '@/components/bits'
import Finder from '@/components/Finder'
import { rowsOf } from '@/lib/rows'
import { editions, isNew, latest } from '@/lib/data'
import { CATEGORY, day } from '@/lib/site'

export const dynamicParams = false
export const generateStaticParams = () => [{ key: CATEGORY }]
export function generateMetadata(): Metadata {
  const e = latest(), title = e ? `도서 문제 ${e.pairs.length}개, ${day(e.edition)} 판` : '도서 문제'
  const description = e ? `이번 판에서 서로 다른 두 독서 질문에 함께 나온 책은 ${[...new Set(e.pairs.map(p => p.book.name))].slice(0, 4).join(', ')} 등입니다. 아는 책을 골라 두 독자에게 소개해 보세요.` : '측정 자료를 기다리는 중입니다.'
  return { title, description, alternates: { canonical: `/category/${CATEGORY}` }, openGraph: { title, description, url: `/category/${CATEGORY}` } }
}
export default function Category() {
  const [e, ...old] = editions()
  if (!e) return <Empty />
  return (
    <main id="main" className="wrap page">
      <div><h1>이번 주 도서 문제</h1><p className="lead">아는 책을 하나 고르세요. 읽지 않은 책은 건너뛰어도 됩니다.</p><div style={{ marginTop: 12 }}><Source edition={e} /></div></div>
      <Finder rows={rowsOf(e)} />
      <h2>문제 전체</h2>
      <PairList items={e.pairs.map(pair => ({ edition: e, pair }))} fresh={isNew} />
      {old.slice(0, 6).map(o => <section key={o.edition} aria-label={`${day(o.edition)} 판`}><details><summary>{day(o.edition)} 판 문제 {o.pairs.length}개</summary><div style={{ maxWidth: 'none' }}><PairList items={o.pairs.map(pair => ({ edition: o, pair }))} /></div></details></section>)}
      <Method edition={e} />
    </main>
  )
}
