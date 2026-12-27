import { editions, findPair, latest } from '@/lib/data'
import { pairCard, size as s } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = '책 한 권과 두 독자의 질문'
export const generateStaticParams = () => editions().flatMap(e => e.pairs.map(p => ({ edition: e.edition, pairId: p.id })))
export default async function Image({ params }: { params: Promise<{ edition: string; pairId: string }> }) {
  const { edition, pairId } = await params, f = findPair(edition, pairId) ?? { edition: latest()!, pair: latest()!.pairs[0] }
  return pairCard(f.edition, f.pair, `${f.pair.book.name}, 누구에게 한 말일까요?`)
}
