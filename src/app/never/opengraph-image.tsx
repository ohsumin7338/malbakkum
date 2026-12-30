import { latest } from '@/lib/data'
import { contentType, poster, size } from '@/lib/og'
import { num } from '@/lib/site'
export { contentType, size }
export const alt = 'AI는 책을 수천 번 소개하면서 한 번도 울지 않았습니다'
export default function Image() { return poster({ top: `AI의 책 소개 ${num(latest()?.intros ?? 0)}편에서`, title: '“울었다”는 0번 나왔습니다', awake: [4, 9, 12], foot: '출처 GenRank.com' }) }
