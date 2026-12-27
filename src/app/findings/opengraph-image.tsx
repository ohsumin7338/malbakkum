import { factsOf } from '@/core/way.mjs'
import { latest } from '@/lib/data'
import { card, footOf, size as s } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = '가장 많이 나왔지만 못 건너간 책'
export default function Image() { const e = latest(), r = e && factsOf(e.atlas).stuck[0]; return card({ title: '가장 많이 나왔는데 못 건너간 책', lines: r?.top ? [[String(r.top.hits), `번 나온 ${r.top.book.name}`], ['0', `번, 나머지 질문 ${e.atlas.asked - 1}개에서는`]] : [], foot: footOf(e) }) }
