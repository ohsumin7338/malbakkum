'use client'
import { useEffect, useRef, useState } from 'react'
import css from './Stage.module.css'

export type Spoken = { text: string; secs: number; silent?: boolean }
type Rec = EventTarget & { lang: string; continuous: boolean; interimResults: boolean; processLocally?: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
type RecClass = { new(): Rec; available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string> }
const engine = () => { const w = window as unknown as { SpeechRecognition?: RecClass; webkitSpeechRecognition?: RecClass }; return w.SpeechRecognition ?? w.webkitSpeechRecognition }
const WHY: Record<string, string> = { 'not-allowed': '마이크를 쓸 수 없습니다. 주소창의 마이크 권한을 확인하거나, 글로 이어 가세요.', 'service-not-allowed': '이 브라우저가 받아쓰기를 막았습니다. 글로 이어 가세요.', network: '받아쓰기 서버에 닿지 못했습니다. 글로 이어 가세요.', 'audio-capture': '마이크를 찾지 못했습니다. 글로 이어 가세요.' }

/** 소리 내어 말하면 객석이 바로 반응한다. 기기 안에서 받아쓸 수 있으면 그렇게 하고, 아니면 먼저 알리고 허락을 받는다. */
export default function Mic({ onText, onDone, onSilent, onFail, label = '소리 내어 말해 보기', plain = false }: { onFail: () => void; onText: (t: string) => void; onDone: (s: Spoken) => void; onSilent?: () => void; label?: string; plain?: boolean }) {
  const [state, setState] = useState<'idle' | 'ask' | 'on' | 'fail'>('idle'), [why, setWhy] = useState(''), [secs, setSecs] = useState(0)
  const rec = useRef<Rec | null>(null), text = useRef(''), t0 = useRef(0), again = useRef(false)
  useEffect(() => () => { again.current = false; rec.current?.abort() }, [])
  useEffect(() => { if (state !== 'on') return; const id = setInterval(() => setSecs(Math.round((Date.now() - t0.current) / 1000)), 500); return () => clearInterval(id) }, [state])
  const fail = (m: string) => { again.current = false; onFail(); setWhy(m); setState('fail') }
  const listen = (local: boolean) => {
    const R = engine(); if (!R) return fail('이 브라우저는 말을 글자로 바꾸지 못합니다. 글로 이어 가세요.')
    const r = new R(); let base = ''; r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; if (local) r.processLocally = true
    r.onresult = e => { const got = Array.from(e.results, x => x[0].transcript.trim()).join(' '); text.current = `${base} ${got}`.trim(); onText(text.current) }
    r.onerror = e => { if (e.error === 'no-speech' || e.error === 'aborted') return; fail(WHY[e.error] ?? '받아쓰기가 멈췄습니다. 글로 이어 가세요.') }
    // 말이 끊기면 스스로 멈추는 브라우저가 있어 끝낼 때까지 다시 켠다
    r.onend = () => { if (again.current) { base = text.current; try { r.start() } catch { /* 이미 켜짐 */ } } }
    rec.current = r; text.current = ''; t0.current = Date.now(); again.current = true; setSecs(0); setState('on'); onText('')
    try { r.start() } catch { fail('마이크를 켜지 못했습니다. 글로 이어 가세요.') }
  }
  const begin = async () => { const R = engine(); if (!R) return fail('이 브라우저는 말을 글자로 바꾸지 못합니다. 글로 이어 가세요.'); let local = false; try { local = (await R.available?.({ langs: ['ko-KR'], processLocally: true })) === 'available' } catch { /* 옛 브라우저 */ } if (local) listen(true); else setState('ask') }
  const end = () => { again.current = false; rec.current?.stop(); setState('idle'); onDone({ text: text.current, secs: Math.max(1, Math.round((Date.now() - t0.current) / 1000)) }) }
  const silent = <button className="btn line" onClick={() => { setState('idle'); onSilent?.() }}>{onSilent ? '소리 없이 연습하기' : '글로 쓰기'}</button>
  return (
    <div className={css.mic} data-mic={state}>
      {state === 'idle' && <button className={plain ? css.link : 'btn'} onClick={begin}>{label}</button>}
      {state === 'ask' && <><p>이 브라우저는 말을 글자로 바꾸려고 목소리를 브라우저 회사의 서버로 보냅니다. 말바꿈은 목소리를 받거나 남기지 않습니다.</p><div className="row"><button className="btn" onClick={() => listen(false)}>알겠습니다, 시작하기</button>{silent}</div></>}
      {state === 'on' && <><p role="status"><b>듣고 있습니다. {secs}초</b> {secs > 60 ? '1분이 지났습니다.' : ''}</p><button className="btn" onClick={end}>다 말했습니다</button></>}
      {state === 'fail' && <><p role="alert">{why}</p>{silent}</>}
    </div>
  )
}
