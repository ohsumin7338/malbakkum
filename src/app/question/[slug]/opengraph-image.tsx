import { decode, latest } from '@/lib/data'
import { contentType, poster, size } from '@/lib/og'
export { contentType, size }
export const alt = '한 질문의 답에서 온 관객들'
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const s = decode((await params).slug), q = latest()?.questions.find(x => x.slug === s); return poster({ top: 'AI에게 이렇게 물었더니', title: q ? `“${q.text}”` : '없는 질문입니다', awake: [3, 8], foot: '출처 GenRank.com' }) }
