'use client'
import { useEffect, useState } from 'react'
type State = 'checking' | 'slow' | 'latest' | 'new' | 'late' | 'empty' | 'error'
/** 열어 둔 화면이 최신 측정 판인지 확인한다. 늦거나 실패해도 지금 객석은 계속 쓸 수 있다고 알린다. */
export default function Fresh({ edition, checked = '' }: { edition: string; checked?: string }) {
  const [state, setState] = useState<State>('checking'), [why, setWhy] = useState(''), [again, setAgain] = useState(0)
  useEffect(() => {
    const c = new AbortController(), slow = setTimeout(() => setState('slow'), 2500), cut = setTimeout(() => c.abort('late'), 9000)
    fetch('/api/edition', { cache: 'no-store', signal: c.signal }).then(async r => {
      if (!r.ok) throw new Error(String(r.status))
      const d = await r.json() as { edition: string | null; state?: string; message?: string }
      setWhy(d.message ?? ''); setState(!d.edition ? 'empty' : d.edition > edition ? 'new' : d.state === 'failed' || d.state === 'empty' ? 'late' : 'latest')
    }).catch(() => { if (c.signal.reason !== 'gone') setState('error') }).finally(() => { clearTimeout(slow); clearTimeout(cut) })
    return () => { clearTimeout(slow); clearTimeout(cut); c.abort('gone') }
  }, [edition, again])
  return (
    <p className="note" role="status" data-fresh={state}>
      {state === 'checking' && `${checked ? `${checked}에 확인한 자료입니다. ` : ''}새 측정 판이 있는지 보고 있습니다.`}
      {state === 'slow' && '확인이 늦어지고 있습니다. 지금 객석은 그대로 쓸 수 있습니다.'}
      {state === 'latest' && `가장 최근 측정 판입니다.${checked ? ` ${checked}에 확인했습니다.` : ''}`}
      {state === 'late' && `${why} 이전 측정 판의 객석을 보여 드립니다.`}
      {state === 'empty' && '새 자료가 비어 있어 이전 측정 판의 객석을 보여 드립니다.'}
      {state === 'new' && <>새 측정 판이 나와 관객이 바뀌었습니다. <button className="more" onClick={() => location.reload()}>새 객석 열기</button></>}
      {state === 'error' && <>새 판을 확인하지 못했습니다. 지금 객석은 그대로 쓸 수 있습니다. <button className="more" onClick={() => { setState('checking'); setAgain(again + 1) }}>다시 확인</button></>}
    </p>
  )
}
