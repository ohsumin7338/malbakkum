import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Method } from '@/components/bits'
import Practice from '@/components/Practice'
import { editions, findPair, latest } from '@/lib/data'
import { day, playPath, SITE } from '@/lib/site'

type P = { params: Promise<{ edition: string; pairId: string }> }
export const dynamicParams = false
export const generateStaticParams = () => editions().flatMap(e => e.pairs.map(p => ({ edition: e.edition, pairId: p.id })))
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { edition, pairId } = await params, f = findPair(edition, pairId)
  if (!f) return {}
  const title = `『${f.pair.book.name}』 두 사람에게 소개하기`
  const description = `“${f.pair.a.text}”와 “${f.pair.b.text}”에 함께 나온 책입니다. 두 독자에게 첫 문장을 다르게 써 보세요. ${day(edition)} 측정.`
  return { title, description, alternates: { canonical: playPath(edition, pairId) }, openGraph: { title, description, url: playPath(edition, pairId) } }
}
export default async function Play({ params }: P) {
  const { edition, pairId } = await params, f = findPair(edition, pairId)
  if (!f) notFound()
  const all = f.edition.pairs, after = all.slice(all.indexOf(f.pair) + 1).concat(all).find(p => p.book.id !== f.pair.book.id)
  return (
    <main id="main" className="wrap">
      {edition !== latest()?.edition && <p className="note" style={{ paddingTop: 16 }}>{day(edition)} 판의 문제입니다. <Link href="/">최신 문제로 가기</Link></p>}
      <Practice edition={f.edition} pair={f.pair} next={after ? { book: after.book.name, path: playPath(edition, after.id) } : null} site={SITE} />
      <div className="page" style={{ paddingTop: 72 }}><Method edition={f.edition} pair={f.pair} /></div>
    </main>
  )
}
