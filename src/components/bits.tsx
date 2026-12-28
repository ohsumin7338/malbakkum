import Link from 'next/link'
import { Origin } from './Finding'
import type { Edition, Pair } from '@/core/edition.mjs'
import { bookPath, day, genrank, playPath, questionPath, shortDay } from '@/lib/site'

/** 색지 두 장 사이에 책 한 권이 꽂힌 병풍. 로고. */
export const Mark = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true"><path d="M1 4 8 7v12l-7-3z" fill="#F7A8B8" /><path d="M8 7l6-3v12l-6 3z" fill="#1D2128" /><path d="M14 4l7 3v12l-7-3z" fill="#93BDF0" /></svg>
)

export function Source({ edition, compact = false }: { edition: Pick<Edition, 'edition' | 'from' | 'to' | 'synthetic'>; compact?: boolean }) {
  if (edition.synthetic) return <p className="note">가상 테스트 자료입니다. GenRank.com 실측이 아닙니다. {day(edition.edition)} 형식 예시</p>
  return <p className="note">출처: <a href={compact ? genrank.home : genrank.category}>GenRank.com</a> {day(edition.edition)} 측정 주, {shortDay(edition.from)} 주부터 {shortDay(edition.to)} 주까지 집계</p>
}

export function PairList({ items, fresh }: { items: { edition: Edition; pair: Pair }[]; fresh?: (e: Edition, p: Pair) => boolean }) {
  return (
    <ul className="pairs">
      {items.map(({ edition, pair: p }) => (
        <li key={edition.edition + p.id}>
          <h3><Link href={bookPath(p.book.slug)}>{p.book.name}</Link>{fresh?.(edition, p) && <span className="tag">새 문제</span>}</h3>
          <div className="qs">
            <span><b>가</b> <Link href={questionPath(p.a.slug)}>{p.a.text}</Link> <b className="n">{p.a.hits}/{p.a.n}</b></span>
            <span><b>나</b> <Link href={questionPath(p.b.slug)}>{p.b.text}</Link> <b className="n">{p.b.hits}/{p.b.n}</b></span>
            <Origin edition={edition} pair={p} />
          </div>
          <Link className="btn line go" href={playPath(edition.edition, p.id)} aria-label={`${p.book.name} 연습하기`}>연습하기</Link>
        </li>
      ))}
    </ul>
  )
}

export function Method({ edition: e, pair }: { edition: Edition; pair?: Pair }) {
  return (
    <div>
      <details>
        <summary>이 문제를 고른 방법</summary>
        <div>
          <p>GenRank.com API에서 도서 질문 {e.questionsRead}개의 같은 기간 집계를 읽었습니다. 질문마다 {e.rule.minHits}회 이상 언급되고 유효 시행이 {e.rule.minTrials}회 이상인 책만 남긴 뒤, 두 질문에 모두 남은 책을 골랐습니다.</p>
          {pair && <p>두 질문에서 관측된 총 {pair.union}권 중 양쪽에 등장한 건 {pair.common}권입니다. 오늘은 그중 한 권을 소개합니다.</p>}
          <p>AI별 기록은 같은 질문을 AI마다 네 번 안팎 물은 결과입니다. 표본이 작아 다음 주에는 달라질 수 있습니다.</p>
          {e.mode === 'explore' && <p>이번 판은 2회 기준을 만족한 짝이 없어 1회 언급까지 낮춘 탐색 문제입니다. 양쪽 모두 1회뿐인 짝은 뺐습니다.</p>}
          {e.mode === 'focus' && <p>이번 판은 기준을 만족한 짝이 {e.pairs.length}개뿐이라 한 문제에 집중합니다.</p>}
        </div>
      </details>
      <details>
        <summary>숫자를 읽는 법</summary>
        <div>
          <p>15/24는 AI에 24번 물었을 때 답변 15번에 그 책이 나왔다는 뜻입니다. AI 서비스 15개가 추천했다는 뜻이 아닙니다.</p>
          <p>언급 횟수는 책의 품질이나 판매량, 독자 만족도가 아닙니다. 교집합과 옆자리 책은 말바꿈이 따로 계산한 결과이고 GenRank.com의 공식 순위가 아닙니다.</p>
        </div>
      </details>
    </div>
  )
}

export function WayMethod({ edition: e }: { edition: Edition }) {
  return (
    <div>
      <details>
        <summary>책 사이의 길을 찾은 방법</summary>
        <div>
          <p>GenRank.com API에서 도서 질문 {e.atlas.asked}개의 같은 기간 집계를 읽었습니다. 질문 하나를 독자 한 부류로 보고, 두 질문의 답에 모두 {e.rule.minHits}번 이상 나온 책을 돌로 놓았습니다. 그다음 가장 적은 책으로 닿는 길을 찾고, 길이가 같으면 더 자주 나온 책을 골랐습니다.</p>
          <p>독자의 이름은 말바꿈이 질문을 읽고 붙인 것입니다. 이름이 같은 다른 작품은 합치지 않고 뺐습니다. 길과 돌은 말바꿈의 자체 계산이며 GenRank.com의 공식 순위가 아닙니다.</p>
          <p>AI의 답변에 책이 나온 기록이지, 실제 독자가 책을 옮겨 읽은 기록은 아닙니다. 표본이 작아 다음 주에는 길이 바뀔 수 있습니다.</p>
        </div>
      </details>
      <details>
        <summary>이어받은 말을 세는 방법</summary>
        <div><p>앞 문장과 앞글자 두 자 이상이 같은 말을 이어받은 말로 봅니다. 조사만 달라도 이어진 것으로 셉니다. 말솜씨를 매긴 값이 아니며, 계산은 모두 이 브라우저 안에서 합니다.</p></div>
      </details>
    </div>
  )
}

export function Empty() {
  return (
    <main className="wrap page" id="main">
      <div>
        <h1>아직 불러온 측정 자료가 없습니다</h1>
        <p className="lead">말바꿈은 GenRank.com의 실제 측정값으로만 문제를 냅니다. 자료가 준비되기 전에는 예시 숫자로 대신하지 않습니다.</p>
      </div>
      <p className="note">운영자: <code>.env.local</code>에 API 키를 저장하고 <code>npm run ready</code>를 실행하세요.</p>
    </main>
  )
}
