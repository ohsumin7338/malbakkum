import { latest } from '@/lib/data'
import { contentType, poster, size } from '@/lib/og'
import { num } from '@/lib/site'
export { contentType, size }
export const alt = '측정 자료로 채운 객석'
export default function Image() { return poster({ top: '자료 상태와 갱신 기록', title: `관객은 AI의 답 ${num(latest()?.answers ?? 0)}편`, awake: [1, 8, 12], foot: '출처 GenRank.com' }) }
