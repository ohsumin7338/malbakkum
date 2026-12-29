import type { Metadata } from 'next'
import Link from 'next/link'
import { Empty, WayMethod } from '@/components/bits'
import Remind from '@/components/Remind'
import Saved from '@/components/Saved'
import Shelf from '@/components/Shelf'
import Stuck from '@/components/Stuck'
import relay from '@/components/Promo.module.css'
import Way from '@/components/Way'
import Week from '@/components/Week'
import { nameOf } from '@/core/way.mjs'
import { checkedOn, endsOf, latest, shelfOf, playsOf, wayText, wayUrl, week } from '@/lib/data'
import { shortDay, SITE } from '@/lib/site'
import { tintOf } from '@/lib/tint'

export const metadata: Metadata = { alternates: { canonical: '/' } }
/** 한 시간마다 다시 그려 자정이 지나면 오늘의 길이 바뀐다. */
export const revalidate = 3600

export default function Home() {
  const e = latest(), days = e ? week(e) : []
  if (!e || !days.length) return <Empty />
  const { from, to } = endsOf(days[0].way), next = days[1]?.way, books = shelfOf(e)
  return (
    <main id="main" className="wrap">
      <Way edition={{ edition: e.edition, from: e.from, to: e.to, synthetic: e.synthetic, rule: e.rule }} atlas={e.atlas} from={from.slug} to={to.slug} site={SITE} plays={playsOf(e)} next={next ? { text: wayText(next), path: wayUrl(next) } : null} when={`${shortDay(days[0].date)} 오늘의 두 사람.`} checked={checkedOn()} shelf={books.length} />
      <div className="page roomy" style={{ paddingTop: 96 }}>
        <Shelf books={books} />
        <section aria-labelledby="pass" className={relay.promo}>
          <div>
            <h2 id="pass">접어서 넘기면, 다음 사람은 말 하나만 봅니다</h2>
            <p>한 사람이 한 문장을 쓰고 종이를 접습니다. 다음 사람은 넘겨받은 말 하나만 보고 다른 독자에게 할 말을 잇습니다. 링크로 보내거나 폰을 돌리다가, 끝에서 다 같이 펼쳐 보세요.</p>
            <Link className="btn" href="/relay">첫 문장 써서 넘기기</Link>
          </div>
          <ol aria-hidden="true">{days[0].way.readers.map((r, i) => <li key={r.slug} style={{ background: tintOf(r.context) }}>{i === 0 ? '접힌 문장' : i === 1 ? '이어받은 말 하나' : '아직 모르는 끝'}</li>)}</ol>
        </section>
        <Stuck edition={e} brief />
        <section aria-labelledby="days">
          <h2 id="days" style={{ marginBottom: 6 }}>날마다 다른 두 사람</h2>
          <p style={{ marginBottom: 16 }}>자정이 지나면 오늘의 두 사람이 바뀝니다. 매주 새로 측정하면 놓을 수 있는 책도 바뀝니다.</p>
          <Week slots={days.map(d => { const x = endsOf(d.way); return { date: d.date, label: d.label, from: nameOf(x.from), to: nameOf(x.to), tints: [tintOf(x.from.context), tintOf(x.to.context)], path: wayUrl(d.way) } })} />
          <div style={{ marginTop: 16 }}><Remind site={SITE} path="/" title="말바꿈 1분 연습" day={4} time="22:00" /></div>
        </section>
        <Saved />
        <section aria-labelledby="one">
          <h2 id="one" style={{ marginBottom: 6 }}>책 한 권이 이미 정해졌다면</h2>
          <p style={{ marginBottom: 14, maxWidth: '58ch' }}>같은 책을 두 사람에게 소개하는 짧은 연습도 있습니다. 두 문장을 쓰고 같은 말을 접으면, 그 사람에게만 한 말이 남습니다.</p>
          <Link className="btn line" href="/category/content-books">책 골라 연습하기</Link>
        </section>
        <WayMethod edition={e} />
      </div>
    </main>
  )
}
