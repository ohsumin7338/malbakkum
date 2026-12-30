import { decode, findBook, starter, sleepers } from '@/lib/data'
import { contentType, poster, size } from '@/lib/og'
export { contentType, size }
export const alt = '잠든 객석에서 한 사람만 깨어 있는 그림'
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const b = findBook(decode((await params).slug)), s = b ? sleepers(b, starter(b)) : 0
  return poster({ top: b ? `『${b.name}』 30초 소개` : '말바꿈', title: b ? `이렇게 소개하면 ${s === b.seats.length ? '모두' : `${b.seats.length}명 중 ${s}명이`} 잡니다` : '객석이 아직 비어 있습니다', awake: b ? [7, 9, 1, 4, 11, 13, 3].slice(0, Math.round((b.seats.length - s) * .75)) : [], foot: '출처 GenRank.com' })
}
