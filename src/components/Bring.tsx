'use client'
import { useState } from 'react'
import { talk } from '@/core/calendar.mjs'
import { genrank, library } from '@/lib/site'
import css from './Way.module.css'

const tomorrow = () => new Date(Date.now() + 33 * 3600e3).toISOString().slice(0, 10)
/** 연습한 말을 실제 모임으로 가져간다: 10분 전 알림과 책 구하기 */
export default function Bring({ title, url, script, first, books, synthetic }: { title: string; url: string; script: string; first: string; books: { name: string; slug: string }[]; synthetic: boolean }) {
  const [date, setDate] = useState(tomorrow), [time, setTime] = useState('19:00'), [done, setDone] = useState(false)
  const save = () => {
    const href = URL.createObjectURL(new Blob([talk({ title: `발표 모임: ${title}`, url, date, time, script, first, now: new Date() })], { type: 'text/calendar' }))
    Object.assign(document.createElement('a'), { href, download: 'malbakkum-talk.ics' }).click(); setTimeout(() => URL.revokeObjectURL(href), 1000); setDone(true)
  }
  return (
    <section className={css.bring} aria-labelledby="bring" data-bring>
      <h2 id="bring">내일 모임에 가져가기</h2>
      <div>
        <h3>모임 10분 전에 첫마디 알림 받기</h3>
        <div className="row"><label className="field"><input type="date" value={date} onChange={e => { setDate(e.target.value); setDone(false) }} aria-label="모임 날짜" /></label><label className="field"><input type="time" value={time} onChange={e => { setTime(e.target.value); setDone(false) }} aria-label="모임 시각" /></label><button className="btn line" disabled={!date || !time} onClick={save}>대본을 일정에 넣기</button></div>
        <p className="note" role="status">{done ? '일정 파일을 저장했습니다. 파일을 열면 캘린더에 대본과 알림이 함께 들어갑니다.' : '기기 캘린더에 한국 시간으로 넣습니다.'}</p>
      </div>
      <div>
        <h3>들고 갈 책 구하기</h3>
        <ul>{books.map(b => <li key={b.name}><b>{b.name}</b> <a href={library(b.name)}>전국 도서관에서 찾기</a>{!synthetic && <> <a href={genrank.book(b.slug)}>GenRank.com 원본</a></>}</li>)}</ul>
        <p className="note">도서관 검색은 국립중앙도서관 국가자료종합목록으로 이어집니다.</p>
      </div>
    </section>
  )
}
