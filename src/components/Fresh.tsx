'use client'
import { useCallback, useEffect, useState } from 'react'
import { shortDay } from '@/lib/site'

type State = 'checking' | 'slow' | 'latest' | 'new' | 'late' | 'empty' | 'error'
/** 열어 둔 화면이 최신 측정 판인지 확인한다. 늦거나 실패해도 지금 연습은 계속 쓸 수 있다고 알린다. */
export default function Fresh({ edition, checked = '' }: { edition: string; checked?: string }) {
  const [state, setState] = useState<State>('checking'), [info, setInfo] = useState<{ checkedAt?: string; message?: string }>({})
  const check = useCallback(async (signal: AbortSignal) => {
    const slow = setTimeout(() => setState('slow'), 2500)
    try {
      const r = await fetch('/api/edition', { cache: 'no-store', signal: AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(9000)]) : signal })
      if (!r.ok) throw new Error(String(r.status))
      const d = await r.json() as { edition: string | null; checkedAt?: string; state?: string; message?: string }
      setInfo(d); setState(!d.edition ? 'empty' : d.edition > edition ? 'new' : d.state === 'failed' || d.state === 'empty' ? 'late' : 'latest')
    } catch { if (!signal.aborted) setState('error') } finally { clearTimeout(slow) }
  }, [edition])
  const [again, setAgain] = useState(0)
  useEffect(() => { const c = new AbortController(); const t = setTimeout(() => void check(c.signal), 0); return () => { clearTimeout(t); c.abort() } }, [check, again])
  const on = info.checkedAt ? shortDay(new Date(Date.parse(info.checkedAt) + 9 * 3600e3).toISOString().slice(0, 10)) : ''
  return (
    <p className="note" role="status" data-fresh={state}>
      {state === 'checking' && `${checked && `${checked}에 확인한 자료입니다. `}새 측정 판이 있는지 다시 보고 있습니다.`}
      {state === 'slow' && '확인이 늦어지고 있습니다. 지금 연습은 그대로 쓸 수 있습니다.'}
      {state === 'latest' && `가장 최근 측정 판입니다.${on && ` ${on}에 확인했습니다.`}`}
      {state === 'late' && `${info.message} 이전 측정 판을 보여 드립니다.${on && ` 마지막 확인 ${on}.`}`}
      {state === 'empty' && '새 자료가 비어 있어 이전 측정 판을 보여 드립니다.'}
      {state === 'new' && <>새 측정 판이 나왔습니다. {/* 새 자료를 받으려면 전체를 다시 불러와야 한다 */}<button className="text" onClick={() => window.open('/', '_self')}>새 판 열기</button></>}
      {state === 'error' && <>새 판을 확인하지 못했습니다. 지금 연습은 그대로 쓸 수 있습니다. <button className="text" onClick={() => { setState('checking'); setAgain(n => n + 1) }}>다시 확인</button></>}
    </p>
  )
}
