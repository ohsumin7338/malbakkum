// @ts-check
import { count } from './words.mjs'
export const SEATS = 24
/** @typedef {import('./words.mjs').Word} Word */
/** @typedef {{ id: string, slug: string, name: string, n: number, seats: { q: number, w: number }[], words: Word[], lead: string[], tone: string | null }} Book n 전체 소개 편수, lead 가장 많이 한 이름씨, tone 가장 많이 한 꾸밈말 */
/** @typedef {{ schema: 2, edition: string, weeks: string[], methodology: string, syncedAt: string, answers: number, intros: number, never: Record<string, number>, questions: { slug: string, text: string, answers: number }[], books: Book[] }} Edition */

/** @param {any} e @returns {string[]} 공개하면 안 되는 이유 */
export function checkEdition(e) {
  /** @type {string[]} */
  const bad = [], day = /^\d{4}-\d{2}-\d{2}$/
  if (e?.schema !== 2) return ['형식이 다릅니다']
  if (!day.test(e.edition) || !e.weeks?.length || e.weeks[0] !== e.edition || !e.weeks.every((/** @type {string} */ w) => day.test(w))) bad.push('측정 주가 이상합니다')
  if (!(e.books?.length >= 5)) bad.push('소개할 책이 다섯 권보다 적습니다')
  const slugs = new Set()
  for (const b of e.books ?? []) {
    const full = 2 ** b.seats.length - 1
    if (slugs.has(b.slug)) bad.push(`${b.name}: 주소가 겹칩니다`); slugs.add(b.slug)
    if (b.seats.length > SEATS || b.seats.length > b.n || b.seats.length < 8) bad.push(`${b.name}: 자리 수가 이상합니다`)
    if (b.seats.some((/** @type {any} */ s) => !e.questions[s.q] || !e.weeks[s.w])) bad.push(`${b.name}: 없는 질문이나 주를 가리킵니다`)
    if (b.words.some((/** @type {Word} */ w) => !w.b || (w.b & ~full) || count(w.b) > w.t || w.t > b.n)) bad.push(`${b.name}: 낱말 수가 맞지 않습니다`)
    if (b.lead.length < 3) bad.push(`${b.name}: 첫 소개를 만들 낱말이 모자랍니다`)
  }
  if (Object.values(e.never ?? {}).some(n => n < 0 || n > e.intros)) bad.push('안 한 말의 횟수가 이상합니다')
  if (/response_text|grk_/.test(JSON.stringify(e))) bad.push('원문이나 키가 섞였습니다')
  return bad
}
