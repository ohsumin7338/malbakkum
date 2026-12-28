import type { Metadata } from 'next'
import Link from 'next/link'
import { Empty, Source, WayMethod } from '@/components/bits'
import Stuck from '@/components/Stuck'
import { josa } from '@/core/finding.mjs'
import { factsOf, kwon, nameOf } from '@/core/way.mjs'
import { latest } from '@/lib/data'
import { day, genrank, wayPath } from '@/lib/site'

export function generateMetadata(): Metadata {
  const e = latest(), title = '가장 많이 나왔지만 못 건너간 책', t = e && factsOf(e.atlas).stuck[0]?.top
  const description = t ? `『${t.book.name}』${josa(t.book.name, '은')} ${t.n}번 중 ${t.hits}번 나왔지만 나머지 질문 ${e.atlas.asked - 1}개에는 없었습니다. ${day(e.edition)} 측정에서 독자 사이를 건너간 책과 못 건너간 책을 찾았습니다.` : '독자 사이를 건너간 책과 못 건너간 책을 찾습니다.'
  return { title, description, alternates: { canonical: '/findings' }, openGraph: { title, description, url: '/findings' } }
}
export default function Findings() {
  const e = latest()
  if (!e) return <Empty />
  const f = factsOf(e.atlas), alone = e.atlas.readers.filter(r => !e.atlas.links.some(l => l.a === r.slug || l.b === r.slug))
  return (
    <main id="main" className="wrap page roomy">
      <div>
        <h1>{f.joined ? `독자 ${f.joined}부류는 어느 둘을 골라도 책 ${kwon(f.within)} 안에 이어집니다` : '이번 판에는 독자를 잇는 책이 없습니다'}</h1>
        <p className="lead">두 사람씩 짝지은 {f.pairs}쌍 중 {f.apart}쌍은 바로 이어 줄 책이 없었습니다. {f.detour > 0 && `그중 ${f.detour}쌍은 가운데에 다른 독자를 세우자 길이 생겼습니다. `}{alone.length > 0 && `${alone.map(nameOf).join(', ')} 독자는 누구와도 이어지지 않았습니다.`}</p>
        <div style={{ marginTop: 12 }}><Source edition={e} /></div>
      </div>
      <Stuck edition={e} />
      {f.keys.length > 0 && (
        <section aria-labelledby="keys">
          <h2 id="keys" style={{ marginBottom: 6 }}>빼면 길이 멀어지는 책</h2>
          <p style={{ marginBottom: 14 }}>이 책 한 권을 치우면 돌아가야 하거나 끊기는 두 사람의 수입니다.</p>
          <ul className="pairs">{f.keys.map(k => { const l = e.atlas.links.find(x => x.books[0].book.id === k.book.id) ?? e.atlas.links.find(x => x.books.some(s => s.book.id === k.book.id))!; return (
            <li key={k.book.id} data-key><h3>{e.synthetic ? k.book.name : <a href={genrank.book(k.book.slug)}>{k.book.name}</a>}</h3><span>{k.longer}쌍이 멀어집니다</span><Link className="btn line go" href={wayPath(l.a, l.b)} aria-label={`${k.book.name}, 이 책이 놓인 길`}>이 책이 놓인 길</Link></li>
          ) })}</ul>
        </section>
      )}
      <WayMethod edition={e} />
    </main>
  )
}
