import { kwon, nameOf, type Reader, type Way } from '@/core/way.mjs'
export const wayTitle = (a: Reader, b: Reader, way: Way | null) => (way ? `${nameOf(a)}에서 ${nameOf(b)}까지, 책 ${kwon(way.stones.length)}이면 건너갑니다` : `${nameOf(a)}에서 ${nameOf(b)}까지는 건너갈 책이 없습니다`)
