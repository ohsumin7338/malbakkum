import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { WayMethod } from '@/components/bits'
import Stuck from '@/components/Stuck'
import Way from '@/components/Way'
import { dailyWays, labelOf, wayBetween } from '@/core/way.mjs'
import { checkedOn, decode, latest, shelfOf, playsOf, wayText, wayUrl } from '@/lib/data'
import { wayTitle } from '@/lib/ways'
import { day, SITE, wayPath } from '@/lib/site'

type P = { params: Promise<{ from: string; to: string }> }
export const dynamicParams = false
export function generateStaticParams() { const r = latest()?.atlas.readers ?? []; return r.flatMap(x => r.filter(y => y !== x).map(y => ({ from: x.slug, to: y.slug }))) }
const find = async (params: P['params']) => {
  const p = await params, e = latest(), a = e?.atlas.readers.find(r => r.slug === decode(p.from)), b = e?.atlas.readers.find(r => r.slug === decode(p.to))
  return e && a && b && a !== b ? { e, a, b, way: wayBetween(e.atlas, a.slug, b.slug) } : null
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await find(params)
  if (!f) return {}
  const title = wayTitle(f.a, f.b, f.way), url = wayPath(...([f.a.slug, f.b.slug].sort() as [string, string]))
  const description = f.way ? `${labelOf(f.a)}에게서 ${f.way.stones.map(s => `『${s.book.name}』`).join(', ')}를 거쳐 ${labelOf(f.b)}에게 갑니다. ${day(f.e.edition)} 측정 기록으로 놓은 책 징검다리입니다.` : `${day(f.e.edition)} 측정에서 “${f.a.text}”와 “${f.b.text}” 사이를 잇는 책은 없었습니다.`
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } }
}
export default async function WayPage({ params }: P) {
  const f = await find(params)
  if (!f) notFound()
  const pool = dailyWays(f.e.atlas), next = pool.find(w => !w.readers.some(r => r.slug === f.a.slug || r.slug === f.b.slug)) ?? pool[0]
  return (
    <main id="main" className="wrap">
      <Way edition={{ edition: f.e.edition, from: f.e.from, to: f.e.to, synthetic: f.e.synthetic, rule: f.e.rule }} atlas={f.e.atlas} from={f.a.slug} to={f.b.slug} site={SITE} plays={playsOf(f.e)} next={next ? { text: wayText(next), path: wayUrl(next) } : null} checked={checkedOn()} shelf={shelfOf(f.e).length} />
      <div className="page roomy" style={{ paddingTop: 96 }}><Stuck edition={f.e} brief /><WayMethod edition={f.e} /></div>
    </main>
  )
}
