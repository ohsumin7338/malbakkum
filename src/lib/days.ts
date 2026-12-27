// 연습한 날짜와 문제 번호만 남긴다. 쓴 문장은 넣지 않는다.
const KEY = 'malbakkum.days.v1', EVENT = 'malbakkum:days'
export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
export const daysRaw = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export function parseDays(raw: string | null): Record<string, string> { try { const v = JSON.parse(raw ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} } catch { return {} } }
export function markToday(id: string) { try { const d = parseDays(daysRaw()); if (!d[today()]) { d[today()] = id; localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(d).sort().slice(-60)))); window.dispatchEvent(new Event(EVENT)) } } catch { /* 저장이 막힌 브라우저 */ } }
export function onDays(f: () => void) { window.addEventListener(EVENT, f); window.addEventListener('storage', f); return () => { window.removeEventListener(EVENT, f); window.removeEventListener('storage', f) } }
