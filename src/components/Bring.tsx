'use client'
import { useState } from 'react'
import { talk } from '@/core/calendar.mjs'
import { library } from '@/lib/site'
import css from './Stage.module.css'
const tomorrow = () => new Date(Date.now() + 33 * 3600e3).toISOString().slice(0, 10)
/** 다 깨웠으면 할 일은 하나, 내일 그 자리로 가져가는 것이다. */
export default function Bring({ name, lines, url }: { name: string; lines: string[]; url: () => string }) {
  const [date, setDate] = useState(tomorrow), [time, setTime] = useState('19:00'), [done, setDone] = useState(false)
  const save = () => { const href = URL.createObjectURL(new Blob([talk({ title: `『${name}』 소개하는 날`, url: url(), date, time, script: lines.join('\n'), first: lines[1] ?? lines[0], now: new Date() })], { type: 'text/calendar' })); Object.assign(document.createElement('a'), { href, download: 'malbakkum-talk.ics' }).click(); setTimeout(() => URL.revokeObjectURL(href), 1000); setDone(true) }
  return (
    <div className={css.bring} data-bring>
      <h2>시작 10분 전에 이 대본을 띄워 드립니다</h2>
      <div className="row"><input type="date" value={date} onChange={e => { setDate(e.target.value); setDone(false) }} aria-label="발표하는 날" /><input type="time" value={time} onChange={e => { setTime(e.target.value); setDone(false) }} aria-label="시작 시각" /><button className="btn" disabled={!date || !time} onClick={save}>캘린더에 넣기</button></div>
      <p className={css.small} role="status">{done ? '일정 파일을 저장했습니다. 열면 대본과 알림이 함께 들어갑니다.' : <>책이 없다면 <a href={library(name)}>가까운 도서관에서 찾기</a></>}</p>
    </div>
  )
}
