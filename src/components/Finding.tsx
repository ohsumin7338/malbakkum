import Link from 'next/link'
import type { Edition, Pair, Side } from '@/core/edition.mjs'
import { findingOf, modelName } from '@/core/finding.mjs'
import { genrank, playPath } from '@/lib/site'
import css from './Finding.module.css'

/** 자료 옆에 붙는 원본 주소: 이 책, 질문 가, 질문 나 */
export function Origin({ edition, pair: p }: { edition: Pick<Edition, 'synthetic'>; pair: Pair }) {
  if (edition.synthetic) return null
  return (
    <p className={css.origin}>출처 GenRank.com 원본: <a href={genrank.book(p.book.slug)}>{p.book.name}</a>, <a href={genrank.question(p.a.slug)}>질문 가</a>, <a href={genrank.question(p.b.slug)}>질문 나</a></p>
  )
}

const Dots = ({ hits, n }: { hits: number; n: number }) => <span className={css.dots} aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} data-on={i < hits ? '' : undefined} />)}</span>

/** 질문 하나에 대한 AI들의 답을 한 줄로. 네 자리씩 AI 한 곳이다. */
export const Strip = ({ side: s }: { side: Side }) => <span className={css.strip} aria-hidden="true">{s.byModel.map(m => <Dots key={m.model} hits={m.hits} n={m.n} />)}</span>

/** AI 한 곳이 한 줄, 물어본 횟수가 좌석. 이 책을 답한 만큼 자리가 찬다. 좁은 화면에서도 모든 AI가 보인다. */
export function Seats({ pair: p, synthetic }: { pair: Pair; synthetic: boolean }) {
  const sides = [p.a, p.b], models = [...new Set(sides.flatMap(s => s.byModel.map(m => m.model)))]
  return (
    <table className={css.seats}>
      <caption>AI마다 같은 질문을 여러 번 했을 때 ‘{p.book.name}’이(가) 답에 나온 횟수입니다. 찬 자리가 나온 횟수입니다.</caption>
      <thead><tr><td />{sides.map((s, i) => <th key={s.slug} scope="col"><b>{'가나'[i]}</b> {synthetic ? s.text : <a href={genrank.question(s.slug)}>{s.text}</a>}</th>)}</tr></thead>
      <tbody>{models.map(id => (
        <tr key={id}><th scope="row">{modelName(id)}</th>{sides.map(s => { const m = s.byModel.find(x => x.model === id); return (
          <td key={s.slug}>{m ? <><Dots hits={m.hits} n={m.n} /><span className={css.of}><span className="hidden">{m.n}번 중 </span>{m.hits}<span className="hidden">번</span></span></> : '집계 없음'}</td>
        ) })}</tr>
      ))}</tbody>
    </table>
  )
}

export function FindingCard({ edition: e, pair: p }: { edition: Edition; pair: Pair }) {
  const f = findingOf(p)
  return (
    <li className={css.item}>
      <h3>{f.lead}</h3>
      <p>{f.detail}</p>
      <Seats pair={p} synthetic={e.synthetic} />
      <Origin edition={e} pair={p} />
      <Link className="btn line" href={playPath(e.edition, p.id)}>{p.book.name}, 두 사람에게 소개해 보기</Link>
    </li>
  )
}
