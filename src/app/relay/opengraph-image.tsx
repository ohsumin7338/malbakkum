import { latest, week } from '@/lib/data'
import { footOf, size as s, wayCard } from '@/lib/og'
export const size = s, contentType = 'image/png', alt = '접힌 종이가 도착했습니다'
export default function Image() { const e = latest(); return wayCard('접힌 종이가 도착했습니다. 말 하나만 보고 이어 써 주세요', e ? week(e)[0]?.way ?? null : null, footOf(e)) }
