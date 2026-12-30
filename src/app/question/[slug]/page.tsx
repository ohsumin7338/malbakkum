import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BookLink, Source } from '@/components/bits'
import { decode, latest } from '@/lib/data'
import { genrank, num, questionPath } from '@/lib/site'
export const revalidate = 86400
const get = (slug: string) => { const e = latest(), q = e?.questions.findIndex(x => x.slug === slug) ?? -1; return e && q >= 0 ? { e, q, x: e.questions[q], books: e.books.map(b => ({ b, seats: b.seats.filter(s => s.q === q).length })).filter(r => r.seats).sort((a, c) => c.seats - a.seats) } : null }
export const generateStaticParams = () => (latest()?.questions ?? []).filter(q => get(q.slug)?.books.length).map(q => ({ slug: q.slug }))
type P = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const g = get(decode((await params).slug)); if (!g) return { title: '없는 질문', robots: { index: false } }; const title = `“${g.x.text}” 답에 나온 책`, description = `AI에게 “${g.x.text}”라고 물은 답 ${g.x.answers}편에서 온 관객입니다. ${g.books.slice(0, 3).map(r => `『${r.b.name}』`).join(', ')} 객석에 앉아 있습니다.`; return { title, description, alternates: { canonical: questionPath(g.x.slug) }, openGraph: { title, description, url: questionPath(g.x.slug) } } }
export default async function Question({ params }: P) {
  const g = get(decode((await params).slug)); if (!g || !g.books.length) notFound()
  return (
    <main id="main" className="wrap page">
      <div><h1>“{g.x.text}”라고 물었더니</h1><p className="lead">AI의 답 {num(g.x.answers)}편이 이 책들을 소개했고, 그 답들이 관객이 되어 앉아 있습니다. <a href={genrank.question(g.x.slug)}>GenRank.com에서 이 질문의 답 원문 보기</a></p></div>
      <ul className="list">{g.books.map(({ b, seats }) => <li key={b.slug}><h3><BookLink slug={b.slug} name={b.name} /></h3><span className="n">{seats}자리</span><p>많이 한 말: {b.words.slice(0, 5).map(w => w.f).join(', ')}</p></li>)}</ul>
      <Source e={g.e} />
    </main>
  )
}
