import Link from 'next/link'
import type { Edition } from '@/core/edition.mjs'
import { doorsOf, factsOf, nameOf } from '@/core/way.mjs'
import { genrank } from '@/lib/site'
import { tintOf } from '@/lib/tint'
import css from './Stuck.module.css'

/** 가장 많이 나왔는데 다른 독자의 답에는 한 번도 나오지 않은 책. 나온 횟수만큼 키가 큰 책등으로 꽂는다. */
export default function Stuck({ edition: e, brief = false }: { edition: Edition; brief?: boolean }) {
  const { stuck } = factsOf(e.atlas)
  if (!stuck.length) return null
  const out = (href: string, text: string) => (e.synthetic ? text : <a href={href}>{text}</a>)
  return (
    <section aria-labelledby="stuck">
      <h2 id="stuck">가장 많이 나왔는데 못 건너간 책</h2>
      <p className={css.lead}>독자 {e.atlas.readers.length}부류 중 {stuck.length}부류는, 가장 많이 나온 책이 나머지 질문 {e.atlas.asked - 1}개에 한 번도 나오지 않았습니다. 책의 키는 AI의 답에 나온 횟수입니다.</p>
      <ol className={css.shelf}>{stuck.slice(0, 7).map(r => { const t = r.top!; return (
        <li key={r.slug} data-spine style={{ '--h': t.hits / t.n, '--c': tintOf(r.context) } as React.CSSProperties}>
          <span className={css.n}><b>{t.hits}</b><span className="hidden">번 나옴. </span></span>
          <span className={css.spine} data-long={t.book.name.length > 13 ? 'very' : t.book.name.length > 9 ? '' : undefined}>{out(genrank.book(t.book.slug), t.book.name)}</span>
          <span className={css.who}>{nameOf(r)}{!e.synthetic && <><br /><a href={genrank.question(r.slug)} aria-label={`${nameOf(r)} 질문 원본, GenRank.com`}>질문 원본</a></>}</span>
        </li>
      ) })}</ol>
      {brief ? <p><Link className="btn line" href="/findings">왜 못 건너갔는지 보기</Link></p> : (
        <ul className={css.list}>{stuck.map(r => { const t = r.top!, doors = doorsOf(e.atlas, r.slug); return (
          <li key={r.slug} data-stuck={r.slug}>
            <h3>{out(genrank.book(t.book.slug), t.book.name)}</h3>
            <div>
              <p>{out(genrank.question(r.slug), `“${r.text}”`)}에 <b>{t.hits}/{t.n}</b>, 나머지 질문 {e.atlas.asked - 1}개에 <b>0</b></p>
              <p className={css.door}>{doors.length ? <>대신 {doors.slice(0, 3).map((d, i) => <span key={d.book.id}>{i > 0 && ', '}{out(genrank.book(d.book.slug), d.book.name)}({d.hits}/{d.n})</span>)}{doors.length > 3 ? ` 등 ${doors.length}권이` : doors.length > 1 ? `, 이 ${doors.length}권이` : '만이'} {nameOf(r)} 쪽으로 건너가는 돌입니다.</> : `${nameOf(r)} 쪽으로는 건너갈 책이 한 권도 없습니다.`}</p>
            </div>
          </li>
        ) })}</ul>
      )}
    </section>
  )
}
