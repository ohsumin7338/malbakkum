import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import { cache } from 'react'
import { josa, kstDay } from '@/core/books.mjs'
import { checkEdition, type Book, type Edition } from '@/core/edition.mjs'
import { asleep, count, heard } from '@/core/words.mjs'

const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.MALBAKKUM_DATA_DIR || 'data')
const read = (f: string): unknown => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e } }

/** 가장 최근 측정 판. 자료가 없으면 null이고 화면은 없다고 말한다. */
export const latest = cache((): Edition | null => {
  const index = read('index.json') as { editions?: string[] } | null
  if (!index && process.env.VERCEL && process.env.NEXT_PHASE !== 'phase-production-build') throw new Error('측정 자료 파일을 찾지 못했습니다')
  const w = index?.editions?.[0]; if (!w) return null
  const e = read(`editions/${w}.json`) as Edition, bad = checkEdition(e)
  if (bad.length) throw new Error(`${w} 판을 쓸 수 없습니다: ${bad.join(' / ')}`)
  return e
})
export type Log = { at: string; state: string; edition?: string; questions?: number; answers?: number; intros?: number; books?: number; changed?: boolean }
export const syncStatus = () => (read('status.json') ?? {}) as { checkedAt?: string; state?: string; message?: string; log?: Log[] }
export const decode = (s: string) => { try { return decodeURIComponent(s).normalize('NFC') } catch { return s } }
export const findBook = (slug: string) => latest()?.books.find(b => b.slug.normalize('NFC') === slug) ?? null

/** AI가 가장 많이 한 말만 이어 붙인 소개. 낱말은 자료에서, 틀은 말바꿈이 쓴 문장이다. 여는 말 뒤의 네 줄을 관객의 질문 네 개가 하나씩 바꾼다. */
export function starter(b: Book): string[] {
  const [x, y, z, w = x, v = y, u = z] = b.lead
  return [`오늘 소개할 책은 『${b.name}』입니다.`, `한마디로 ${x}${josa(x, '과', '와')} ${y}의 책입니다.`, `${z}${josa(z, '과', '와')} ${w}도 빼놓을 수 없습니다.`, `${v}에 대한 깊은 통찰을 줍니다.`, b.tone ? `${b.tone} 이야기를 좋아한다면 추천합니다.` : `${u}에 관심 있다면 추천합니다.`]
}
export const sleepers = (b: Book, script: string[]) => count(asleep(script.join(' '), b.words, b.name))
/** 첫 화면에 설 만한 책: 한글 제목, 가득 찬 객석, 다 재우는 소개 */
export const stage = cache((): Book[] => (latest()?.books ?? []).filter(b => /^[가-힣0-9\s,.]+$/.test(b.name) && b.name.length <= 12 && b.seats.length === 24 && sleepers(b, starter(b)) >= 19))
/** 오늘(한국 시간)부터 며칠 동안의 책. 많이 나온 책과 덜 나온 책을 섞어 돌린다. */
export function days(n = 7) {
  const pool = stage(), now = kstDay(Date.now()); if (!pool.length) return []
  const step = [7, 5, 11, 13, 3].find(s => pool.length % s) ?? 1
  return Array.from({ length: Math.min(n, pool.length) }, (_, i) => { const d = new Date((now + i) * 864e5); return { book: pool[((now + i) * step) % pool.length], date: d.toISOString().slice(0, 10), label: '일월화수목금토'[d.getUTCDay()] } })
}
/** 첫 화면의 빠른 고르기: 오늘의 책과 많이 소개된 책 */
export const picks = cache((): Book[] => { const d = days(1)[0]?.book; return [...new Set([...(d ? [d] : []), ...stage()])].slice(0, 6) })
/** 겹친 말을 많은 자리부터 */
export const stale = (b: Book, text: string) => [...new Map(heard(text, b.words, b.name).map(h => [h.word.s, h.word])).values()].sort((x, y) => count(y.b) - count(x.b))
/** 화면으로 보내는 만큼만 */
export const forStage = (b: Book, e: Edition) => ({ slug: b.slug, name: b.name, n: b.n, words: b.words, seats: b.seats.map(s => ({ text: e.questions[s.q].text, slug: e.questions[s.q].slug, week: e.weeks[s.w] })) })
export type StageBook = ReturnType<typeof forStage>
