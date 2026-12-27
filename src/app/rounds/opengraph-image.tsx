import { latest } from '@/lib/data'
import { card, footOf, size as s } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = '모임 3라운드 진행표'
export default function Image() { const e = latest(), p = e?.pairs[0]; return card({ title: '오늘 모임 3라운드 진행표', lines: p ? [['가', p.a.text], ['나', p.b.text]] : [], foot: footOf(e) }) }
