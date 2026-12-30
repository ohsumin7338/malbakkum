import { contentType, poster, size } from '@/lib/og'
export { contentType, size }
export const alt = 'AI가 이미 한 말을 듣고 모두 잠든 객석에서 한 사람만 깨어 있는 그림'
export default function Image() { return poster({ top: '내일 책을 소개한다면', title: '그 말, AI가 벌써 했어요', awake: [9], foot: '말바꿈 · 출처 GenRank.com'.replace(' · ', ', ') }) }
