import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PairList, Source } from '@/components/bits'
import { contextByKey } from '@/core/contexts.mjs'
import { decode, isNew, pairsOfQuestion, questionSlugs } from '@/lib/data'
import { genrank, questionPath } from '@/lib/site'

type P = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => questionSlugs().map(slug => ({ slug }))
const load = (slug: string) => { const items = pairsOfQuestion(slug); return items.length ? { items, side: items[0].pair.a.slug === slug ? items[0].pair.a : items[0].pair.b } : null }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const slug = decode((await params).slug), f = load(slug)
  if (!f) return {}
  const title = `“${f.side.text}”라고 묻는 독자에게 말 걸기`
  const books = [...new Set(f.items.map(i => i.pair.book.name))].slice(0, 3).join(', ')
  const description = `이 질문에 나온 책(${books})을 다른 독자에게도 소개하며 첫 문장을 비교합니다.`
  return { title, description, alternates: { canonical: questionPath(slug) }, openGraph: { title, description, url: questionPath(slug) } }
}
export default async function Question({ params }: P) {
  const slug = decode((await params).slug), f = load(slug)
  if (!f) notFound()
  const { opener, label } = contextByKey(f.side.context), e = f.items[0].edition
  return (
    <main id="main" className="wrap page">
      <div>
        <h1>{f.side.text}</h1>
        <p className="lead">말바꿈은 이 질문을 {label}의 질문으로 읽었습니다.{opener && <> 이렇게 시작해 볼 수 있습니다. “{opener}” (직접 쓴 예문)</>}</p>
        <div style={{ marginTop: 12 }}><Source edition={e} />{!e.synthetic && <p className="note"><a href={genrank.question(slug)}>GenRank.com에서 질문 원문과 답변 보기</a></p>}</div>
      </div>
      <section aria-labelledby="play"><h2 id="play" style={{ marginBottom: 16 }}>이 독자와 다른 독자를 비교하는 문제</h2><PairList items={f.items} fresh={isNew} /></section>
    </main>
  )
}
