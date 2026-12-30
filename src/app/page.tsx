import type { Metadata } from 'next'
import Link from 'next/link'
import { Empty, Method, Source } from '@/components/bits'
import Door from '@/components/Door'
import css from '@/components/Door.module.css'
import Fresh from '@/components/Fresh'
import Kept from '@/components/Kept'
import Never from '@/components/Never'
import { hall } from '@/core/crowd.mjs'
import { ASKS, CLOSE } from '@/core/sparks.mjs'
import { asleep } from '@/core/words.mjs'
import { days, latest, picks, sleepers, starter } from '@/lib/data'
import { bookPath, WHAT } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }
/** 한 시간마다 다시 그려 자정이 지나면 오늘의 책이 바뀐다. */
export const revalidate = 3600
export default function Home() {
  const e = latest(), b = days(1)[0]?.book; if (!e || !b) return <Empty />
  const n = b.seats.length, ai = starter(b), own = [ai[0], ...ASKS.map(a => a.sparks[0].line), CLOSE], slim = (x: { slug: string; name: string }) => ({ slug: x.slug, name: x.name })
  const crowd = (on: (i: number) => boolean, h: number) => ({ __html: hall({ on, n: 18, cols: 6, w: 600, h, gap: 92 }) }), up = (lines: string[]) => { const m = asleep(lines.join(' '), b.words, b.name); return (i: number) => !(m & (2 ** i)) }
  return (
    <main id="main">
      <section className={css.home} aria-labelledby="top">
        <div className={css.words}><h1 id="top">AI가 써 준 대로 소개하면, 객석이 잡니다</h1><p>{WHAT}</p></div>
        <div className={css.pit}><svg viewBox="0 0 600 262" role="img" aria-label="모두 잠든 객석에서 한 사람만 깨어 있는 그림" dangerouslySetInnerHTML={crowd(i => i === 9, 290)} /></div>
        <Door all={e.books.map(slim)} picks={picks().map(slim)} />
      </section>
      <div className="wrap page">
        <div style={{ marginTop: -8 }}><Source e={e} /><Fresh edition={e.edition} /></div>
        <Kept week={e.edition} />
        <section aria-labelledby="turn">
          <h2 id="turn">질문 네 개 뒤, 대본은 이렇게 바뀝니다</h2>
          <p style={{ marginTop: 8 }}>오늘의 책 『{b.name}』의 실제 객석입니다. 관객은 이 책을 추천한 AI의 답이고, 자기가 한 말을 들으면 잡니다.</p>
          <div className={css.turn}>
            <figure><svg viewBox="0 0 600 262" aria-hidden="true" dangerouslySetInnerHTML={crowd(up(ai), 290)} /><figcaption><b>AI가 써 준 소개: {n}명 중 {sleepers(b, ai)}명이 잡니다</b><p>{ai.join(' ')}</p></figcaption></figure>
            <figure data-mine><svg viewBox="0 0 600 262" aria-hidden="true" dangerouslySetInnerHTML={crowd(up(own), 290)} /><figcaption><b>대답으로 만든 소개: {sleepers(b, own) ? `${n}명 중 ${sleepers(b, own)}명만 잡니다` : `${n}명이 모두 듣습니다`}</b><p>{own.join(' ')}</p></figcaption></figure>
          </div>
          <p style={{ marginTop: 20 }}><Link className="btn lamp" href={bookPath(b.slug)}>『{b.name}』{b.name.length > 8 ? '' : ' 객석'}에서 해 보기</Link></p>
        </section>
        <Never intros={e.intros} never={e.never} words={['울었다', '밑줄', '졸았다', '지하철', '우리 할머니', '냉장고', '반납']} link />
        <Method e={e} />
      </div>
    </main>
  )
}
