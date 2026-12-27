// @ts-check
export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const CODE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
/** @param {string} s */
const esc = s => s.replace(/[\\;,]/g, m => `\\${m}`)
/** 한국 시간 기준 매주 30분 일정 @param {{ title: string, url: string, weekday: number, time: string, now: Date }} o */
export function calendar({ title, url, weekday, time, now }) {
  const k = new Date(now.getTime() + 9 * 3600e3), [h, m] = time.split(':').map(Number)
  const start = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + ((weekday - k.getUTCDay() + 7) % 7), h, m))
  if (start <= k) start.setUTCDate(start.getUTCDate() + 7)
  /** @param {Date} d */
  const f = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '').slice(0, 15)
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//malbakkum//KO', 'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${now.getTime()}@malbakkum`, `DTSTAMP:${f(now)}Z`, `DTSTART;TZID=Asia/Seoul:${f(start)}`, 'DURATION:PT30M', `RRULE:FREQ=WEEKLY;BYDAY=${CODE[weekday]}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`이번 주 문제 열기 ${url}`)}`, `URL:${url}`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
}
