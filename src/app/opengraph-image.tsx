import { latest } from '@/lib/data'
import { card, footOf, pairCard, size as s } from '@/lib/og'
import { TAGLINE } from '@/lib/site'
export const size = s, contentType = 'image/png', alt = '말바꿈: 같은 책을 두 사람에게 다르게 소개하는 연습'
export default function Image() { const e = latest(); return e ? pairCard(e, e.pairs[0]) : card({ title: TAGLINE, lines: [], foot: footOf(null) }) }
