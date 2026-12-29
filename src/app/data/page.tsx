import type { Metadata } from 'next'
import { Empty, Source } from '@/components/bits'
import Fresh from '@/components/Fresh'
import { latest, syncStatus } from '@/lib/data'
import { day, genrank } from '@/lib/site'

export const revalidate = 3600
const title = '자료 상태와 갱신 기록', description = '말바꿈이 쓰는 GenRank.com 측정 판, 마지막 확인 시각, 갱신 기록과 읽은 질문의 원본 링크입니다. 자료가 늦거나 비거나 오류가 났을 때 화면이 무엇을 알리는지도 적었습니다.'
export const metadata: Metadata = { title, description, alternates: { canonical: '/data' }, openGraph: { title, description, url: '/data' } }
const clock = (iso: string) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const STATE: Record<string, string> = { ok: '확인함', failed: '실패, 이전 판 유지', empty: '쓸 자료 없음, 이전 판 유지' }

export default function Data() {
  const e = latest(), s = syncStatus()
  if (!e) return <Empty />
  return (
    <main id="main" className="wrap page roomy">
      <div>
        <h1>{day(e.edition)} 측정 판을 쓰고 있습니다</h1>
        <p className="lead">질문 {e.atlas.asked}개, 책 {e.summary.books.toLocaleString('ko-KR')}권입니다. 매주 월, 화, 수요일에 새 판이 나왔는지 확인하고, 검사를 통과하면 화면이 저절로 바뀝니다.</p>
        <div style={{ marginTop: 12 }}><Source edition={e} /><Fresh edition={e.edition} checked={s.checkedAt ? clock(s.checkedAt) : ''} /></div>
      </div>
      <section aria-labelledby="log">
        <h2 id="log" style={{ marginBottom: 12 }}>갱신 기록</h2>
        {s.log?.length ? <table className="plain"><thead><tr><th scope="col">확인한 때</th><th scope="col">결과</th><th scope="col">측정 판</th><th scope="col">읽은 양</th></tr></thead>
          <tbody>{s.log.map(l => <tr key={l.at}><td>{clock(l.at)}</td><td>{STATE[l.state] ?? l.state}{l.state === 'ok' && (l.changed ? ', 자료 바뀜' : ', 바뀐 것 없음')}</td><td>{l.edition ? day(l.edition) : '없음'}</td><td>{l.questions ? `질문 ${l.questions}개, 책 ${l.books?.toLocaleString('ko-KR')}권` : '없음'}</td></tr>)}</tbody></table> : <p>아직 갱신 기록이 없습니다. 첫 자동 확인이 끝나면 여기에 남습니다.</p>}
      </section>
      <section aria-labelledby="when">
        <h2 id="when" style={{ marginBottom: 12 }}>자료에 문제가 생기면</h2>
        <dl className="states">
          <dt>응답이 느릴 때</dt><dd>“확인이 늦어지고 있습니다. 지금 연습은 그대로 쓸 수 있습니다.”</dd>
          <dt>GenRank.com API가 응답하지 않거나 한도를 다 썼을 때</dt><dd>“GenRank.com API가 응답하지 않았습니다. 이전 측정 판을 보여 드립니다.” 마지막으로 확인한 날을 함께 적습니다.</dd>
          <dt>새 판에 쓸 자료가 없을 때</dt><dd>“새 자료가 비어 있어 이전 측정 판을 보여 드립니다.”</dd>
          <dt>인터넷이 끊겨 확인하지 못했을 때</dt><dd>“새 판을 확인하지 못했습니다.” 옆에 다시 확인 단추가 나옵니다.</dd>
          <dt>두 사람 사이에 놓을 책이 없을 때</dt><dd>“건너갈 책이 없습니다.” 가장 많이 나온 책이 왜 막혔는지 알리고, 이어지는 두 사람으로 보내 줍니다.</dd>
        </dl>
      </section>
      <section aria-labelledby="read">
        <h2 id="read" style={{ marginBottom: 12 }}>이번 판에서 읽은 질문</h2>
        <ul className="read">{e.summary.questions.map(q => <li key={q.slug}>{e.synthetic ? q.text : <a href={genrank.question(q.slug)}>{q.text}</a>}<span>책 {q.books}권</span></li>)}</ul>
        <p className="note" style={{ marginTop: 12 }}>질문을 누르면 GenRank.com 원본 페이지로 갑니다. 책 수는 이 기간 집계에 나온 책을 센 값입니다.</p>
      </section>
    </main>
  )
}
