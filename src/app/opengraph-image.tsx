import { latest, week } from '@/lib/data'
import { footOf, size as s, wayCard } from '@/lib/og'
import { TAGLINE } from '@/lib/site'
export const size = s, contentType = 'image/png', alt = TAGLINE
export default function Image() { const e = latest(); return wayCard(TAGLINE, e ? week(e)[0]?.way ?? null : null, footOf(e)) }
