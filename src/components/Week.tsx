import Link from 'next/link'
import css from './Week.module.css'
export type Slot = { date: string; label: string; name: string; path: string; face: string }
/** 이레 동안의 객석. 자정마다 오늘 자리가 바뀐다. */
export default function Week({ slots }: { slots: Slot[] }) {
  return <ol className={css.week} data-week>{slots.map((s, i) => <li key={s.date}><Link href={s.path}><svg viewBox="-10 -14 120 124" aria-hidden="true" dangerouslySetInnerHTML={{ __html: s.face }} /><span><b>{i === 0 ? '오늘' : i === 1 ? '내일' : `${s.label}요일`}</b>{s.name}</span></Link></li>)}</ol>
}
