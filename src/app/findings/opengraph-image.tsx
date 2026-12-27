import { byPower, findingOf } from '@/core/finding.mjs'
import { latest } from '@/lib/data'
import { card, footOf, size as s } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = 'AI마다 달랐던 책 추천'
export default function Image() { const e = latest(), p = e && (byPower(e.pairs)[0] ?? e.pairs[0]); return card({ title: p ? findingOf(p).lead : 'AI마다 달랐던 책 추천', lines: [], foot: `${p ? findingOf(p).detail + ' ' : ''}${footOf(e)}` }) }
