import { decode, pairsOfQuestion, questionSlugs } from '@/lib/data'
import { card, footOf, size as s } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = '독서 질문과 연습할 책'
export const generateStaticParams = () => questionSlugs().map(slug => ({ slug }))
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decode((await params).slug), items = pairsOfQuestion(slug), { pair: p, edition } = items[0]
  return card({ title: (p.a.slug === slug ? p.a : p.b).text, lines: [...new Set(items.map(i => i.pair.book.name))].slice(0, 2).map((n, i) => [String(i + 1), n]), foot: `이 독자에게 첫 문장을 써 보세요. ${footOf(edition)}` })
}
