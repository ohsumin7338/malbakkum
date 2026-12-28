import type { Metadata } from 'next'
import { Empty } from '@/components/bits'
import Relay from '@/components/Relay'
import { endsOf, latest, week } from '@/lib/data'
import { SITE } from '@/lib/site'

const title = '접어서 넘기기, 말 하나만 보고 이어 쓰기', description = '한 사람이 한 문장을 쓰고 종이를 접어 넘깁니다. 다음 사람은 넘겨받은 말 하나만 보고 취향이 다른 독자에게 할 말을 이어 씁니다. 끝까지 가서 펼치면 말이 어떻게 바뀌었는지 보입니다.'
export const metadata: Metadata = { title, description, alternates: { canonical: '/relay' }, openGraph: { title: '접힌 종이가 도착했습니다', description, url: '/relay' } }
export const revalidate = 3600
export default function Page() {
  const e = latest(), way = e && week(e)[0]?.way
  if (!e || !way) return <Empty />
  const { from, to } = endsOf(way)
  return <main id="main" className="wrap"><Relay edition={{ edition: e.edition, from: e.from, to: e.to, synthetic: e.synthetic }} atlas={e.atlas} start={[from.slug, to.slug]} site={SITE} /></main>
}
