import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Source } from '@/components/bits'
import Fresh from '@/components/Fresh'
import Stage from '@/components/Stage'
import { decode, findBook, forStage, latest, starter } from '@/lib/data'
import { bookPath, genrank, questionPath } from '@/lib/site'

export const revalidate = 86400
export const generateStaticParams = () => (latest()?.books ?? []).map(b => ({ slug: b.slug }))
type P = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = findBook(decode((await params).slug)); if (!b) return { title: '객석이 없는 책', robots: { index: false } }
  const w = b.words.slice(0, 4).map(x => x.f), title = `『${b.name}』 소개, AI가 이미 한 말`, description = `AI가 『${b.name}』을 소개한 ${b.n}편에서 가장 많이 한 말은 ${w.join(', ')}입니다. 관객의 질문 네 개에 대답하면 나만 할 수 있는 30초 소개가 됩니다.`
  return { title, description, alternates: { canonical: bookPath(b.slug) }, openGraph: { title, description, url: bookPath(b.slug) } }
}
export default async function BookPage({ params }: P) {
  const e = latest(), b = findBook(decode((await params).slug)); if (!e || !b) notFound()
  const top = [...b.words].sort((x, y) => y.t - x.t).slice(0, 14), qs = [...new Set(b.seats.map(s => s.q))].map(q => ({ ...e.questions[q], seats: b.seats.filter(s => s.q === q).length }))
  return (
    <main id="main">
      <Stage book={forStage(b, e)} first={starter(b)} week={e.edition} intros={e.intros} never={e.never} />
      <div className="wrap page">
        <div style={{ marginTop: -8 }}><Source e={e} /><Fresh edition={e.edition} /></div>
        <section aria-labelledby="said">
          <h2 id="said">AI가 『{b.name}』 이야기를 할 때마다 나오는 말</h2>
          <p style={{ margin: '8px 0 12px' }}>AI의 소개 {b.n}편에서 셌습니다. <a href={genrank.book(b.slug)}>GenRank.com에서 이 책 보기</a></p>
          <ol className="bars">{top.map(w => <li key={w.s}><span style={{ width: `${w.t / b.n * 100}%` }} /><b>{w.f}</b><i>{b.n}편 중 {w.t}편</i></li>)}</ol>
        </section>
        <section aria-labelledby="from">
          <h2 id="from" style={{ marginBottom: 8 }}>관객은 이런 질문에서 왔습니다</h2>
          <ul className="list">{qs.map(q => <li key={q.slug}><h3><Link href={questionPath(q.slug)}>{q.text}</Link></h3><span className="n">{q.seats}자리</span><p><a href={genrank.question(q.slug)}>GenRank.com에서 AI의 답 원문 보기</a></p></li>)}</ul>
        </section>
        <p><Link className="btn lamp" href="/books">다른 책 고르기</Link></p>
      </div>
    </main>
  )
}
