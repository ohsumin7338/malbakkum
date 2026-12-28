'use client'
import { useEffect, useRef, useState } from 'react'
import css from './Voice.module.css'

export type Take = { url: string; secs: number; peaks: number[] }
const MAX = 30
/** 여러 녹음을 차례로 들려준다 */
export function playAll(urls: string[], end: () => void) {
  const a = new Audio(); let i = 0
  const next = () => { if (i >= urls.length) { end(); return } a.src = urls[i++]; a.play().catch(end) }
  a.onended = next; next()
  return () => { a.onended = null; a.pause(); end() }
}
export const Wave = ({ peaks }: { peaks: number[] }) => <svg className={css.wave} viewBox={`0 0 ${peaks.length * 3} 24`} preserveAspectRatio="none" aria-hidden="true"><path d={peaks.map((p, i) => { const h = Math.max(1, p * 11); return `M${i * 3 + 1} ${12 - h}v${h * 2}` }).join('')} /></svg>

/** 글 대신 목소리로 남긴다. 녹음은 이 화면에만 있고 어디로도 보내지 않으며, 화면을 닫으면 사라진다. */
export default function Voice({ who, take, onTake }: { who: string; take: Take | null; onTake: (t: Take | null) => void }) {
  const [on, setOn] = useState(false), [secs, setSecs] = useState(0), [say, setSay] = useState(''), [playing, setPlaying] = useState(false)
  const stop = useRef<() => void>(() => {}), quiet = useRef<() => void>(() => {})
  useEffect(() => () => { stop.current(); quiet.current() }, [])
  const record = async () => {
    setSay('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setSay('이 브라우저에서는 녹음할 수 없습니다. 글로 적어 주세요.'); return }
    let stream: MediaStream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { setSay('마이크를 쓸 수 없습니다. 브라우저의 마이크 권한을 켜거나 글로 적어 주세요.'); return }
    const rec = new MediaRecorder(stream), parts: Blob[] = [], raw: number[] = [], began = performance.now()
    const ctx = new AudioContext(), ear = ctx.createAnalyser(), buf = new Uint8Array(512); ear.fftSize = 512; ctx.createMediaStreamSource(stream).connect(ear)
    const tick = setInterval(() => { ear.getByteTimeDomainData(buf); raw.push(Math.max(...buf.map(v => Math.abs(v - 128))) / 128); const s = (performance.now() - began) / 1000; setSecs(Math.floor(s)); if (s >= MAX) stop.current() }, 100)
    rec.ondataavailable = e => parts.push(e.data)
    rec.onstop = () => {
      clearInterval(tick); stream.getTracks().forEach(t => t.stop()); void ctx.close(); setOn(false); stop.current = () => {}
      const s = Math.max(1, Math.round((performance.now() - began) / 1000)), step = Math.max(1, raw.length / 48), top = Math.max(.05, ...raw)
      onTake({ url: URL.createObjectURL(new Blob(parts, { type: rec.mimeType })), secs: s, peaks: Array.from({ length: Math.min(48, raw.length || 1) }, (_, i) => (raw[Math.floor(i * step)] ?? 0) / top) })
    }
    stop.current = () => { if (rec.state !== 'inactive') rec.stop() }
    rec.start(); setSecs(0); setOn(true)
  }
  const play = () => { if (playing) { quiet.current(); return } setPlaying(true); quiet.current = playAll([take!.url], () => setPlaying(false)) }
  return (
    <div className={css.voice} data-voice={on ? 'on' : take ? 'take' : 'idle'}>
      {take && !on ? <><button onClick={play} aria-label={`${who}에게 한 말 ${playing ? '멈추기' : '듣기'}`}>{playing ? '멈추기' : '듣기'}</button><Wave peaks={take.peaks} /><span>{take.secs}초</span><button className={css.plain} onClick={() => onTake(null)} aria-label={`${who}에게 한 말 지우기`}>지우기</button></>
        : <button onClick={on ? () => stop.current() : record} aria-label={`${who}에게 ${on ? '말하기 마치기' : '목소리로 말하기'}`}>{on ? `말하기 마치기 ${secs}초` : '목소리로 말하기'}</button>}
      <span role="status" className={css.say}>{say}</span>
    </div>
  )
}
