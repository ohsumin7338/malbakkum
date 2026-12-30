import type { Metadata } from 'next'
import { Empty, Source } from '@/components/bits'
import Fresh from '@/components/Fresh'
import { latest, syncStatus } from '@/lib/data'
import { day, genrank, num } from '@/lib/site'
export const revalidate = 3600
const title = '자료 상태와 갱신 기록', description = '객석을 채운 GenRank.com 측정 판, 마지막 확인 시각과 갱신 기록, 읽은 질문의 원본 링크입니다. 자료가 늦거나 비거나 오류가 났을 때의 안내도 적었습니다.'
export const metadata: Metadata = { title, description, alternates: { canonical: '/data' }, openGraph: { title, description, url: '/data' } }
const clock = (iso: string) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const STATE: Record<string, string> = { ok: '확인함', failed: '실패, 이전 판 유지', empty: '쓸 자료 없음, 이전 판 유지' }
export default function Data() {
  const e = latest(), s = syncStatus(), log = (s.log ?? []).filter(l => l.intros || l.state !== 'ok'); if (!e) return <Empty />
  return (
    <main id="main" className="wrap page">
      <div><h1>{day(e.edition)} 측정 판의 관객이 앉아 있습니다</h1><p className="lead">매주 월, 화, 수요일에 새 판을 확인합니다. 받은 답은 저장해 두고, 새 주의 답만 더 받아 검사를 통과하면 객석을 바꿉니다.</p><div style={{ marginTop: 14 }}><Source e={e} /><Fresh edition={e.edition} checked={s.checkedAt ? clock(s.checkedAt) : ''} /></div></div>
      <section aria-labelledby="log"><h2 id="log">갱신 기록</h2>{log.length ? <table><thead><tr><th scope="col">확인한 때</th><th scope="col">결과</th><th scope="col">읽은 양</th></tr></thead><tbody>{log.map(l => <tr key={l.at}><td>{clock(l.at)}</td><td>{STATE[l.state] ?? l.state}{l.state === 'ok' && (l.changed ? ', 객석 바뀜' : ', 그대로')}</td><td>{l.intros ? `답 ${num(l.answers ?? 0)}편, 책 소개 ${num(l.intros)}편` : '없음'}</td></tr>)}</tbody></table> : <p>첫 자동 확인이 끝나면 여기에 남습니다.</p>}</section>
      <section aria-labelledby="when"><h2 id="when">자료에 문제가 생기면 화면이 이렇게 알립니다</h2><dl style={{ maxWidth: '64ch' }}>
        <dt>응답이 느릴 때</dt><dd>“확인이 늦어지고 있습니다. 지금 객석은 그대로 쓸 수 있습니다.”</dd>
        <dt>GenRank.com API가 응답하지 않거나 한도를 다 썼을 때</dt><dd>“GenRank.com API가 응답하지 않았습니다. 이전 측정 판의 객석을 보여 드립니다.”</dd>
        <dt>새 판이 비었을 때</dt><dd>“새 자료가 비어 있어 이전 측정 판의 객석을 보여 드립니다.”</dd>
        <dt>확인하지 못했을 때</dt><dd>“새 판을 확인하지 못했습니다.” 옆에 다시 확인 단추가 나옵니다.</dd>
        <dt>찾는 책의 객석이 없을 때</dt><dd>“AI가 소개한 답이 12편보다 적어 아직 객석을 못 채웠습니다.”</dd>
        <dt>마이크를 쓸 수 없을 때</dt><dd>까닭을 알리고, 소리 없이 연습하는 단추를 보여 줍니다.</dd></dl></section>
      <section aria-labelledby="read"><h2 id="read">읽은 질문 {e.questions.length}개</h2><ul className="list">{e.questions.map(q => <li key={q.slug}><a href={genrank.question(q.slug)}>{q.text}</a><span>답 {q.answers}편</span></li>)}</ul></section>
    </main>
  )
}
