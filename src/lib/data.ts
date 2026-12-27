import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import { cache } from 'react'
import { dailyPair, dailyPool, kstDay } from '@/core/finding.mjs'
import { checkEdition, type Edition, type Pair } from '@/core/edition.mjs'

const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.MALBAKKUM_DATA_DIR || 'data')
const read = (f: string): unknown => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e } }

/** 최신 판부터. 실측 판이 없으면 빈 배열이고, 화면은 없다고 말한다. */
export const editions = cache((): Edition[] => {
  const index = read('index.json') as { editions?: string[] } | null
  // 배포된 서버에서 파일을 못 찾은 것이면 '자료 없음'으로 착각하지 않고 멈춘다. 이전 화면이 그대로 남는다.
  if (!index && process.env.VERCEL && process.env.NEXT_PHASE !== 'phase-production-build') throw new Error('측정 자료 파일을 찾지 못했습니다')
  return (index?.editions ?? []).map(w => {
    const e = read(`editions/${w}.json`) as Edition
    const bad = checkEdition(e)
    if (bad.length) throw new Error(`${w} 판을 쓸 수 없습니다: ${bad.join(' / ')}`)
    if (e.synthetic && process.env.MALBAKKUM_REHEARSAL !== '1') throw new Error('가상 자료로는 공개용 빌드를 만들 수 없습니다.')
    return e
  })
})

export const syncStatus = () => (read('status.json') ?? {}) as { checkedAt?: string; state?: string; message?: string }
export type Placed = { edition: Edition; pair: Pair }
export const latest = () => editions()[0] ?? null
export const findPair = (edition: string, id: string): Placed | null => {
  const e = editions().find(x => x.edition === edition), pair = e?.pairs.find(p => p.id === id)
  return e && pair ? { edition: e, pair } : null
}
/** 같은 문제가 여러 판에 있으면 가장 최근 것만 */
const placed = (keep: (p: Pair) => boolean): Placed[] => {
  const seen = new Set<string>()
  return editions().flatMap(edition => edition.pairs.filter(p => keep(p) && !seen.has(p.id) && seen.add(p.id)).map(pair => ({ edition, pair })))
}
export const pairsOfBook = (slug: string) => placed(p => p.book.slug === slug)
export const pairsOfQuestion = (slug: string) => placed(p => p.a.slug === slug || p.b.slug === slug)
export const bookSlugs = () => [...new Set(editions().flatMap(e => e.pairs.map(p => p.book.slug)))]
export const questionSlugs = () => [...new Set(editions().flatMap(e => e.pairs.flatMap(p => [p.a.slug, p.b.slug])))]
/** 바로 전 판에 없던 문제. 전 판이 없으면 표시하지 않는다. */
export const isNew = (e: Edition, p: Pair) => { const all = editions(), before = all[all.indexOf(e) + 1]; return !!before && !before.pairs.some(q => q.id === p.id) }
export const decode = (s: string) => { try { return decodeURIComponent(s).normalize('NFC') } catch { return s } }

/** 오늘(한국 시간)부터 이레 동안의 문제 */
export function week(e: Edition) {
  const now = kstDay(Date.now()), n = Math.min(7, dailyPool(e.pairs).length)
  return Array.from({ length: n }, (_, i) => { const date = new Date((now + i) * 864e5); return { pair: dailyPair(e.pairs, now + i), date: date.toISOString().slice(0, 10), label: `${date.getUTCDate()}일 ${'일월화수목금토'[date.getUTCDay()]}` } })
}
