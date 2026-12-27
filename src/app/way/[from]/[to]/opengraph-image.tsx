import { wayBetween } from '@/core/way.mjs'
import { decode, latest } from '@/lib/data'
import { footOf, size as s, wayCard } from '@/lib/og'
import { wayTitle } from '@/lib/ways'
export const size = s, contentType = 'image/png', alt = '두 독자 사이에 놓인 책'
export default async function Image({ params }: { params: Promise<{ from: string; to: string }> }) {
  const p = await params, e = latest(), a = e?.atlas.readers.find(r => r.slug === decode(p.from)), b = e?.atlas.readers.find(r => r.slug === decode(p.to))
  const way = e && a && b ? wayBetween(e.atlas, a.slug, b.slug) : null
  return wayCard(a && b ? wayTitle(a, b, way) : '말바꿈', way, footOf(e))
}
