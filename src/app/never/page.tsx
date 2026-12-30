import type { Metadata } from 'next'
import { BookLink, Empty, Source } from '@/components/bits'
import Never from '@/components/Never'
import { ASKS } from '@/core/sparks.mjs'
import { count } from '@/core/words.mjs'
import { latest } from '@/lib/data'
import { num } from '@/lib/site'
export function generateMetadata(): Metadata { const e = latest(), title = `AI가 책을 ${num(e?.intros ?? 0)}번 소개하며 한 번도 안 한 말`, description = '울었다 0번, 밑줄 0번. AI의 책 소개를 모두 세어 읽은 사람만 할 수 있는 말을 찾았습니다. 한 낱말로 객석을 가장 많이 재우는 책도 함께 봅니다.'; return { title, description, alternates: { canonical: '/never' }, openGraph: { title, description, url: '/never' } } }
export default function NeverPage() {
  const e = latest(); if (!e) return <Empty />
  const top = e.books.filter(b => b.seats.length >= 20).map(b => ({ b, w: b.words[0], c: count(b.words[0].b) })).sort((x, y) => y.c / y.b.seats.length - x.c / x.b.seats.length || y.b.n - x.b.n).slice(0, 8)
  return (
    <main id="main" className="wrap page">
      <Never level="h1" intros={e.intros} never={e.never} words={ASKS.flatMap(a => a.sparks.map(s => s.word))} />
      <section aria-labelledby="one"><h2 id="one">한마디에 객석이 거의 다 잠드는 책</h2><p style={{ margin: '8px 0 8px' }}>이 책을 소개할 때 이 낱말을 쓰면, AI가 벌써 한 이야기로 들립니다.</p>
        <ol className="list">{top.map(({ b, w, c }) => <li key={b.slug}><h3><BookLink slug={b.slug} name={b.name} /></h3><span className="n">{b.seats.length}명 중 {c}명</span><p>‘{w.f}’. AI의 소개 {b.n}편 가운데 {w.t}편에 나온 말입니다.</p></li>)}</ol></section>
      <div><Source e={e} /><p className="note">안 한 말은 AI의 답에서 책을 소개한 대목에 그 표현이 나온 횟수입니다. 예를 들어 “울었다”는 ‘울었’과 ‘펑펑 울’을 찾아 셌습니다. ‘눈물’은 다른 말이라 넣지 않았습니다. 표현 목록은 <a href="https://github.com/ohsumin7338/malbakkum/blob/main/src/core/sparks.mjs">코드</a>에 있습니다.</p></div>
    </main>
  )
}
