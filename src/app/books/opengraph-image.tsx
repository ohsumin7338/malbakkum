import { latest } from '@/lib/data'
import { contentType, poster, size } from '@/lib/og'
export { contentType, size }
export const alt = '책마다 다른 객석에서 잠든 관객들'
export default function Image() { return poster({ top: '소개할 책 고르기', title: `객석 ${latest()?.books.length ?? 0}곳이 열려 있습니다`, awake: [2, 6, 10, 15], foot: '출처 GenRank.com' }) }
