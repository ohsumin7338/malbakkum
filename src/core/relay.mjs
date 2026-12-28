// @ts-check
// 접어서 넘기기: 앞사람의 문장은 접혀 있고, 다음 사람은 넘겨받은 말 하나만 보고 이어 쓴다.
// 종이는 주소의 # 뒤에만 담긴다. # 뒤는 브라우저가 서버로 보내지 않는다.
import { carried } from './way.mjs'
import { words } from './text.mjs'

/** @typedef {{ r: string[], b: string[], l: string[], w: string }} Paper r 독자(질문) 차례, b 사이에 놓인 책, l 지금까지의 문장, w 다음 사람에게 넘기는 말 */
export const LINE = 90

/** 다음 사람에게 넘길 수 있는 말: 두 글자 이상인 낱말 @param {string} line */
export const passable = line => words(line).filter(w => w.length >= 2).slice(0, 8)
/** @param {Paper} p @param {string} line 넘겨받은 말이 들어 있는가 */
export const keeps = (p, line) => !p.w || carried(p.w, line).length > 0
/** @param {Paper} p @param {string} line @param {string} word @returns {Paper} */
export function write(p, line, word) {
  const last = p.l.length === p.r.length - 1
  if (p.l.length >= p.r.length) throw new Error('이미 다 쓴 종이입니다')
  if (!keeps(p, line)) throw new Error('넘겨받은 말이 없습니다')
  if (!last && !passable(line).includes(word)) throw new Error('내 문장에 있는 말을 넘겨야 합니다')
  return { ...p, l: [...p.l, line.trim().slice(0, LINE)], w: last ? '' : word }
}

/** @param {Paper} p */
export function pack(p) {
  const bytes = new TextEncoder().encode(JSON.stringify([1, p.r, p.b, p.l, p.w]))
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
/** 남이 보낸 주소이므로 모양과 길이를 모두 확인한다. 맞지 않으면 null @param {string} s @returns {Paper | null} */
export function unpack(s) {
  try {
    if (!s || s.length > 6000) return null
    const v = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))))
    if (!Array.isArray(v) || v[0] !== 1) return null
    const [, r, b, l, w] = v
    /** @param {unknown} a @param {number} max */
    const texts = (a, max) => Array.isArray(a) && a.every(x => typeof x === 'string' && x.length > 0 && x.length <= max)
    if (!texts(r, 120) || !texts(b, 120) || !texts(l, LINE) || typeof w !== 'string' || w.length > LINE) return null
    if (r.length < 2 || r.length > 6 || b.length !== r.length - 1 || l.length < 1 || l.length > r.length || new Set(r).size !== r.length) return null
    if (l.length < r.length && !passable(l[l.length - 1]).includes(w)) return null
    return { r, b, l, w: l.length === r.length ? '' : w }
  } catch { return null }
}
