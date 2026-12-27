'use client'
import { useState } from 'react'
import { calendar, WEEKDAYS } from '@/core/calendar.mjs'

/** 모임이나 연습 시간을 기기 캘린더에 매주 일정으로 넣는다. */
export default function Remind({ site, path, title, day = 5, time = '18:30' }: { site: string; path: string; title: string; day?: number; time?: string }) {
  const [d, setD] = useState(day), [t, setT] = useState(time), [done, setDone] = useState(false)
  const save = () => {
    const url = URL.createObjectURL(new Blob([calendar({ title, url: site + path, weekday: d, time: t, now: new Date() })], { type: 'text/calendar' }))
    Object.assign(document.createElement('a'), { href: url, download: 'malbakkum.ics' }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setDone(true)
  }
  return (
    <div>
      <div className="row">
        <label className="field">매주 <select value={d} onChange={e => { setD(Number(e.target.value)); setDone(false) }} aria-label="요일">{WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}요일</option>)}</select></label>
        <label className="field"><input type="time" value={t} onChange={e => { setT(e.target.value); setDone(false) }} aria-label="시각" /></label>
        <button className="btn line" onClick={save} disabled={!t}>내 캘린더에 넣기</button>
      </div>
      <p className="note" role="status">{done ? '일정 파일을 저장했습니다. 파일을 열면 캘린더에 매주 일정으로 들어갑니다.' : ''}</p>
    </div>
  )
}
