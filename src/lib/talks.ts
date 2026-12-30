// 남겨 둔 대본. 누른 사람만, 이 브라우저에만 남긴다.
import type { StageBook } from './data'
const KEY = 'malbakkum.talks.v2', EVENT = 'malbakkum:talks'
export type Talk = { slug: string; name: string; lines: string[]; awake: number; of: number; week: string; at: string }
export const talksRaw = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export function parseTalks(raw: string | null): Talk[] { try { const v = JSON.parse(raw ?? '[]'); return Array.isArray(v) ? v.filter(t => typeof t?.slug === 'string' && Array.isArray(t.lines) && t.lines.every((l: unknown) => typeof l === 'string')).slice(0, 12) : [] } catch { return [] } }
export function keepTalk(t: Talk): boolean { try { localStorage.setItem(KEY, JSON.stringify([t, ...parseTalks(talksRaw()).filter(x => x.slug !== t.slug)].slice(0, 12))); window.dispatchEvent(new Event(EVENT)); return true } catch { return false } }
export function dropTalk(slug: string) { try { localStorage.setItem(KEY, JSON.stringify(parseTalks(talksRaw()).filter(x => x.slug !== slug))); window.dispatchEvent(new Event(EVENT)) } catch { /* 저장이 막힌 브라우저 */ } }
export function onTalks(f: () => void) { window.addEventListener(EVENT, f); window.addEventListener('storage', f); return () => { window.removeEventListener(EVENT, f); window.removeEventListener('storage', f) } }

/** 대본은 주소의 # 뒤에 담는다. 서버로 가지 않는다. */
export const pack = (lines: string[]) => { const b = new TextEncoder().encode(JSON.stringify(lines)); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
export function unpack(hash: string): string[] | null {
  const m = /^#t=([A-Za-z0-9_-]{4,4000})$/.exec(hash); if (!m) return null
  try { const v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return Array.isArray(v) && v.length > 0 && v.length <= 12 && v.every(l => typeof l === 'string' && l.length <= 160) ? v : null } catch { return null }
}
export const split = (t: string) => (t.match(/[^.!?\n]+[.!?]*/g) ?? []).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s)).map(s => s.slice(0, 160)).slice(0, 12)
export type { StageBook }
