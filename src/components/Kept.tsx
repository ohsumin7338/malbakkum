'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { bookPath, shortDay } from '@/lib/site'
import { dropTalk, onTalks, pack, parseTalks, talksRaw } from '@/lib/talks'
/** 남겨 둔 대본. AI의 답은 매주 바뀌므로 지난주에 새로웠던 말이 이번 주에는 흔할 수 있다. */
export default function Kept({ week }: { week: string }) {
  const list = parseTalks(useSyncExternalStore(onTalks, talksRaw, () => null)); if (!list.length) return null
  return (
    <section aria-labelledby="kept" data-kept>
      <h2 id="kept">남겨 둔 대본</h2>
      <ul className="list">{list.map(t => (
        <li key={t.slug}><h3><Link href={`${bookPath(t.slug)}#t=${pack(t.lines)}`}>『{t.name}』</Link></h3><span className="n">{t.of}명 중 {t.awake}명</span><p>{t.week === week ? `${shortDay(t.week)} 측정 판에서 잰 값입니다.` : `${shortDay(t.week)} 판에서 잰 값입니다. 관객이 바뀌었으니 열어서 다시 재 보세요.`} <button className="more" onClick={() => dropTalk(t.slug)} aria-label={`『${t.name}』 대본 지우기`}>지우기</button></p></li>
      ))}</ul>
    </section>
  )
}
