import type { Metadata } from 'next'
import { Empty, Source } from '@/components/bits'
import { FindingCard } from '@/components/Finding'
import css from '@/components/Finding.module.css'
import { byPower, findingOf } from '@/core/finding.mjs'
import { latest } from '@/lib/data'
import { day, genrank } from '@/lib/site'

export function generateMetadata(): Metadata {
  const e = latest(), title = 'AI마다 달랐던 책 추천'
  const description = e ? `${findingOf((byPower(e.pairs)[0] ?? e.pairs[0])).lead}. ${day(e.edition)} 측정에서 찾은 뜻밖의 추천을 AI별 기록과 함께 봅니다.` : '측정 자료를 기다리는 중입니다.'
  return { title, description, alternates: { canonical: '/findings' }, openGraph: { title, description, url: '/findings' } }
}
export default function Findings() {
  const e = latest()
  if (!e) return <Empty />
  const list = byPower(e.pairs), s = e.summary, top = s.questions[0]
  const none = s.questions.filter(q => q.all === 0).length
  return (
    <main id="main" className="wrap page">
      <div>
        <h1>AI에게 책을 물었더니, 답이 이렇게 갈렸습니다</h1>
        <p className="lead">질문 {s.questions.length}개에 나온 책은 모두 {s.books}권입니다. 그중 {s.oneQuestion}권은 한 질문에만 나왔습니다. {none > 0 && `질문 ${none}개에서는 모든 AI가 함께 꼽은 책이 한 권도 없었습니다.`}</p>
        <div style={{ marginTop: 12 }}><Source edition={e} /></div>
      </div>
      <section aria-labelledby="odd"><h2 id="odd" style={{ marginBottom: 16 }}>한 AI만 답했거나, 독자마다 답한 AI가 달랐던 책</h2>
        {list.length ? <ul className={css.list}>{list.map(p => <FindingCard key={p.id} edition={e} pair={p} />)}</ul> : <p>이번 판에는 그런 책이 없습니다.</p>}
      </section>
      <section aria-labelledby="agree">
        <h2 id="agree" style={{ marginBottom: 6 }}>질문마다 AI가 얼마나 달랐나</h2>
        <p style={{ marginBottom: 12 }}>{top && <>가장 많이 갈린 질문은 “{top.text}”입니다. 책 {top.books}권이 나왔고 {top.single}권은 한 AI만 답했습니다.</>}</p>
        <ul className="pairs">{s.questions.map(q => <li key={q.slug} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}><span>{e.synthetic ? q.text : <a href={genrank.question(q.slug)}>{q.text}</a>}</span><span>책 {q.books}권, 모두가 꼽은 책 {q.all}권</span></li>)}</ul>
        <p className="note" style={{ marginTop: 12 }}>말바꿈의 자체 계산이며 GenRank.com의 공식 순위가 아닙니다. AI마다 네 번 안팎 물은 작은 표본이라 다음 주에는 달라질 수 있고, 책의 품질을 뜻하지 않습니다.</p>
      </section>
    </main>
  )
}
