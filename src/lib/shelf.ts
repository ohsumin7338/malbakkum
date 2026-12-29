// 건넌 책의 번호와 날짜만 이 브라우저에 남긴다. 쓴 문장은 넣지 않는다.
const KEY = 'malbakkum.shelf.v1', EVENT = 'malbakkum:shelf'
export const shelfRaw = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export function parseShelf(raw: string | null): Record<string, string> { try { const v = JSON.parse(raw ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} } catch { return {} } }
/** 새로 꽂힌 책의 번호를 돌려준다 */
export function putOnShelf(ids: string[], date: string): string[] {
  try { const have = parseShelf(shelfRaw()), added = ids.filter(id => !have[id]); if (added.length) { for (const id of added) have[id] = date; localStorage.setItem(KEY, JSON.stringify(have)); window.dispatchEvent(new Event(EVENT)) } return added } catch { return [] }
}
export function onShelf(f: () => void) { window.addEventListener(EVENT, f); window.addEventListener('storage', f); return () => { window.removeEventListener(EVENT, f); window.removeEventListener('storage', f) } }
