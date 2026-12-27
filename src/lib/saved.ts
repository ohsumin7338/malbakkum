export type Saved = { id: string; edition: string; pairId: string; book: string; questions: [string, string]; first: [string, string]; revised: [string | null, string | null]; savedAt: string }
const KEY = 'malbakkum.saved.v1'
const EVENT = 'malbakkum:saved'
const ok = (x: unknown): x is Saved => { const s = x as Saved; return !!s && typeof s.id === 'string' && typeof s.book === 'string' && typeof s.edition === 'string' && typeof s.pairId === 'string' && Array.isArray(s.first) && Array.isArray(s.revised) && Array.isArray(s.questions) }
export function parse(raw: string | null): Saved[] { try { const v = JSON.parse(raw ?? '[]'); return Array.isArray(v) ? v.filter(ok) : [] } catch { return [] } }
export const snapshot = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export function subscribe(f: () => void) { window.addEventListener(EVENT, f); window.addEventListener('storage', f); return () => { window.removeEventListener(EVENT, f); window.removeEventListener('storage', f) } }
/** 저장할 수 없는 브라우저면 false */
export function store(list: Saved[]) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30))); window.dispatchEvent(new Event(EVENT)); return true } catch { return false } }
