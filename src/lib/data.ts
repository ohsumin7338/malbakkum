import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import { cache } from 'react'
import { kstDay } from '@/core/finding.mjs'
import { allWays, dailyWays, kwon, nameOf, type Way } from '@/core/way.mjs'
import { playPath, shortDay, wayPath } from './site'
import { tintOf } from './tint'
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

export const syncStatus = () => (read('status.json') ?? {}) as { checkedAt?: string; state?: string; message?: string; log?: { at: string; state: string; edition?: string; questions?: number; books?: number; changed?: boolean }[] }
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

/** 길의 양 끝 */
export const endsOf = (w: Way) => ({ from: w.readers[0], to: w.readers[w.readers.length - 1] })
export const wayText = (w: Way) => { const { from, to } = endsOf(w); return `${nameOf(from)}에서 ${nameOf(to)}까지, 책 ${kwon(w.stones.length)}` }
export const wayUrl = (w: Way) => { const { from, to } = endsOf(w); return wayPath(from.slug, to.slug) }
/** 오늘(한국 시간)부터 이레 동안의 길 */
export function week(e: Edition) {
  const pool = dailyWays(e.atlas), now = kstDay(Date.now())
  return Array.from({ length: Math.min(7, pool.length) }, (_, i) => { const date = new Date((now + i) * 864e5); return { way: pool[(now + i) % pool.length], date: date.toISOString().slice(0, 10), label: `${date.getUTCDate()}일 ${'일월화수목금토'[date.getUTCDay()]}` } })
}
/** 돌 하나만 자세히 연습할 수 있는 문제의 주소 */
export const playsOf = (e: Edition): Record<string, string> => Object.fromEntries(e.pairs.map(p => [`${[p.a.slug, p.b.slug].sort().join('|')}|${p.book.id}`, playPath(e.edition, p.id)]))
export type Spine = { id: string; name: string; slug: string; tint: string; path: string }
/** 길을 건너면 책장에 꽂히는 책. 어느 길에서든 한 번은 돌이 되는 책만 센다. */
export function shelfOf(e: Edition): Spine[] {
  const found = new Map<string, Spine>()
  for (const w of allWays(e.atlas).flatMap(x => (x.way ? [x.way] : [])).sort((x, y) => x.stones.length - y.stones.length)) w.stones.forEach((s, i) => { if (!found.has(s.book.id)) found.set(s.book.id, { ...s.book, tint: tintOf(w.readers[i].context), path: wayUrl(w) }) })
  return [...found.values()]
}
/** 마지막으로 확인한 날(한국 시간) */
export const checkedOn = () => { const t = syncStatus().checkedAt; return t ? shortDay(new Date(Date.parse(t) + 9 * 3600e3).toISOString().slice(0, 10)) : '' }
