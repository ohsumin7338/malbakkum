import Link from 'next/link'
import { person } from '@/core/crowd.mjs'
import { num } from '@/lib/site'
import css from './Never.module.css'
/** AI가 책을 소개하며 한 번도 안 한 말. 이 서비스가 존재하는 까닭이다. */
export default function Never({ intros, never, words, level = 'h2', link = false }: { intros: number; never: Record<string, number>; words: string[]; level?: 'h1' | 'h2'; link?: boolean }) {
  const H = level
  return (
    <section className={css.never} aria-labelledby="never">
      <div>
        <H id="never">AI는 책을 {num(intros)}번 소개하면서 한 번도 울지 않았습니다</H>
        <p className="lead">줄거리, 주제, 수상 이력은 AI가 다 말했습니다. 그런데 “울었다”는 {never['울었다']}번, “밑줄”은 {never['밑줄']}번 나왔습니다. 읽은 사람만 할 수 있는 말이 비어 있습니다. 내일 그 자리에서 할 말이 바로 그것입니다.</p>
        {link && <p style={{ marginTop: 14 }}><Link href="/never">AI가 안 한 말 모두 보기</Link></p>}
      </div>
      <ul>{words.map(w => <li key={w} data-zero={never[w] ? undefined : ''}><b>{w}</b><span>{never[w]}번</span></li>)}</ul>
      <svg className={css.face} viewBox="-10 -14 120 150" aria-hidden="true" dangerouslySetInnerHTML={{ __html: person(9, true) }} />
    </section>
  )
}
