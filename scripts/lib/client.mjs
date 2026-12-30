// GenRank.com API v2 클라이언트. 계정 한도보다 낮은 자체 상한(분당 24, 하루 600, 월 5000. 참가자 한도는 분당 30, 하루 1,000, 월 10,000)을 지킨다.
import { readJson, writeAtomic } from './util.mjs'

const BASE = 'https://www.genrank.com/api/v2'
export const LIMITS = { minute: 24, day: 600, month: 5000 }

export class ApiError extends Error {
  /** kind: auth | quota | rate | unavailable | timeout | network | notfound | gone | moved | request | badjson */
  constructor(kind, message, extra = {}) { super(message); this.name = 'ApiError'; this.kind = kind; Object.assign(this, extra) }
}

const kst = ms => new Date(ms + 9 * 3600e3).toISOString()

export function createClient({ key, ledgerFile, fetchImpl = fetch, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, log = () => {}, limits = LIMITS, timeoutMs = 20000 }) {
  const ledger = readJson(ledgerFile) ?? { day: '', dayCount: 0, month: '', monthCount: 0 }
  const recent = []
  let remoteLeft = Infinity
  const stats = { calls: 0, stale: 0 }

  async function admit() {
    const t = kst(now())
    if (ledger.day !== t.slice(0, 10)) { ledger.day = t.slice(0, 10); ledger.dayCount = 0 }
    if (ledger.month !== t.slice(0, 7)) { ledger.month = t.slice(0, 7); ledger.monthCount = 0 }
    if (ledger.dayCount >= limits.day) throw new ApiError('quota', `자체 하루 상한 ${limits.day}건에 닿았습니다. 내일 다시 실행하면 이어서 받습니다.`)
    if (ledger.monthCount >= limits.month) throw new ApiError('quota', `자체 월 상한 ${limits.month}건에 닿았습니다.`)
    if (remoteLeft <= 2) throw new ApiError('quota', '계정의 남은 한도가 거의 없어 멈췄습니다.')
    while (recent.length && now() - recent[0] >= 60000) recent.shift()
    if (recent.length >= limits.minute) { await sleep(60000 - (now() - recent[0]) + 250); while (recent.length && now() - recent[0] >= 60000) recent.shift() }
    recent.push(now()); ledger.dayCount++; ledger.monthCount++; stats.calls++
    if (ledgerFile) writeAtomic(ledgerFile, JSON.stringify(ledger))
  }

  async function get(pathname, params = {}) {
    const url = new URL(BASE + pathname)
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    for (let attempt = 1; ; attempt++) {
      await admit()
      let res
      try {
        res = await fetchImpl(url, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) })
      } catch (e) {
        const kind = e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'timeout' : 'network'
        if (attempt < 3) { log(`${pathname}: ${kind}, 다시 시도 ${attempt}/2`); await sleep(2000 * attempt); continue }
        throw new ApiError(kind, kind === 'timeout' ? `${pathname}: ${timeoutMs / 1000}초 안에 답이 오지 않았습니다.` : `${pathname}: 연결하지 못했습니다.`)
      }
      const left = ['X-Quota-Remaining', 'X-Quota-Month-Remaining'].map(h => res.headers.get(h)).filter(v => v !== null && v !== '').map(Number).filter(Number.isFinite)
      if (left.length) remoteLeft = Math.min(...left)
      let body = null
      try { body = await res.json() } catch { if (res.ok) throw new ApiError('badjson', `${pathname}: JSON이 아닌 응답입니다.`) }
      if (res.ok) { if (res.headers.get('X-GenRank-Stale')) { stats.stale++; log(`${pathname}: 서버가 이전 계산값을 보냈습니다(X-GenRank-Stale).`) } return body }

      const code = body?.code ?? ''
      const wait = Math.min(Number(res.headers.get('Retry-After')) || 0, 120)
      if (res.status === 401 || res.status === 403) throw new ApiError('auth', 'API 키가 거절됐습니다. .env.local의 GENRANK_API_KEY를 확인해 주세요. 다시 시도하지 않고 멈췄습니다.')
      if (res.status === 301) throw new ApiError('moved', `${pathname}: 다른 항목으로 합쳐졌습니다.`, { to: body?.redirected_to })
      if (res.status === 404) throw new ApiError('notfound', `${pathname}: ${code || '없음'}`)
      if (res.status === 410) throw new ApiError('gone', `${pathname}: 삭제된 항목입니다.`)
      if (res.status === 429 && code === 'QUOTA_EXCEEDED') throw new ApiError('quota', '계정 한도를 모두 썼습니다. 한도가 풀린 뒤 다시 실행하면 이어서 받습니다.')
      if (res.status === 429 || res.status === 503 || res.status === 500) {
        if (attempt < 3) { const s = wait || 5 * attempt; log(`${pathname}: ${res.status}, ${s}초 뒤 다시 시도`); await sleep(s * 1000); continue }
        throw new ApiError(res.status === 429 ? 'rate' : 'unavailable', `${pathname}: ${res.status} 응답이 계속됩니다.`)
      }
      throw new ApiError('request', `${pathname}: ${res.status} ${code}`)
    }
  }
  return { get, stats, ledger }
}
