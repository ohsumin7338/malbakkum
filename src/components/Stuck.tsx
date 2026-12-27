import Link from 'next/link'
import type { Edition } from '@/core/edition.mjs'
import { doorsOf, factsOf, nameOf } from '@/core/way.mjs'
import { genrank } from '@/lib/site'
import css from './Stuck.module.css'

/** 가장 많이 나왔는데 다른 독자의 답에는 한 번도 나오지 않은 책 */
export default function Stuck({ edition: e, limit }: { edition: Edition; limit?: number }) {
  const { stuck } = factsOf(e.atlas), list = limit ? stuck.slice(0, limit) : stuck
  if (!list.length) return null
  const out = (href: string, text: string) => (e.synthetic ? text : <a href={href}>{text}</a>)
  return (
    <section aria-labelledby="stuck">
      <h2 id="stuck">가장 많이 나왔는데 못 건너간 책</h2>
      <p className={css.lead}>질문 {e.atlas.asked}개 중 {stuck.length}개는, 가장 많이 나온 책이 나머지 질문 {e.atlas.asked - 1}개에 한 번도 나오지 않았습니다.</p>
      <ul className={css.list}>{list.map(r => { const t = r.top!, doors = doorsOf(e.atlas, r.slug); return (
        <li key={r.slug} data-stuck={r.slug}>
          <h3>{out(genrank.book(t.book.slug), t.book.name)}</h3>
          <p className={css.tally}><span><b>{t.hits}</b>/{t.n}</span> {out(genrank.question(r.slug), `“${r.text}”`)}</p>
          <p className={css.tally}><span><b>0</b></span> 나머지 질문 {e.atlas.asked - 1}개</p>
          <p>{doors.length ? <>대신 {doors.slice(0, 3).map((d, i) => <span key={d.book.id}>{i > 0 && ', '}{out(genrank.book(d.book.slug), d.book.name)}({d.hits}/{d.n})</span>)}{doors.length > 3 ? ` 등 ${doors.length}권이` : doors.length > 1 ? `, 이 ${doors.length}권이` : '만이'} {nameOf(r)}{ ' 쪽으로 건너가는 돌입니다.'}</> : `${nameOf(r)} 쪽으로는 건너갈 책이 한 권도 없습니다.`}</p>
        </li>
      ) })}</ul>
      {limit && stuck.length > limit && <p><Link className="btn line" href="/findings">못 건넌 책 {stuck.length}권과 길목의 책 보기</Link></p>}
    </section>
  )
}
