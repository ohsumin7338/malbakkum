'use client'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { daysRaw, onDays, parseDays } from '@/lib/days'
import css from './Week.module.css'

export type Slot = { date: string; label: string; from: string; to: string; tints: string[]; path: string }
/** 오늘부터 7일의 길. 연습한 날은 자리가 찬다. */
export default function Week({ slots }: { slots: Slot[] }) {
  const done = parseDays(useSyncExternalStore(onDays, daysRaw, () => null)), total = Object.keys(done).length
  return (
    <>
      <ol className={css.week} data-week>{slots.map((s, i) => (
        <li key={s.date} data-done={done[s.date] ? '' : undefined}><Link href={i ? s.path : '/'}><b>{i === 0 ? '오늘' : i === 1 ? '내일' : s.label}</b><span style={{ background: s.tints[0] }}>{s.from}</span><span style={{ background: s.tints[1] }}>{s.to}</span>{done[s.date] && <em>연습함</em>}</Link></li>
      ))}</ol>
      <p className="note" role="status">{total ? `이 브라우저에서 ${total}일 연습했습니다.` : '문장을 접어 보면 그날 자리가 찹니다.'} 새 측정 판이 나오면 남은 길이 바뀝니다.</p>
    </>
  )
}
