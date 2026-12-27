import { bookSlugs, decode, pairsOfBook } from '@/lib/data'
import { pairCard, size as s } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = '책과 그 책이 나온 두 질문'
export const generateStaticParams = () => bookSlugs().map(slug => ({ slug }))
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const f = pairsOfBook(decode((await params).slug))[0]; return pairCard(f.edition, f.pair, `${f.pair.book.name}, 첫 문장을 바꿔 보세요`) }
