'use client'
import { useEffect, useRef, useState } from 'react'
import { segments } from '@/core/text.mjs'
import css from './Practice.module.css'

export type Verdict = { kind: 'match' | 'miss' | 'unsure'; clue: string | null }
const canSpeak = () => typeof speechSynthesis !== 'undefined'
/** 기기에 있는 한국어 목소리로 읽는다. 소리를 녹음하거나 보내지 않는다. */
function speak(texts: string[], fail: () => void) {
  speechSynthesis.cancel()
  const voice = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('ko') && v.localService)
  if (!voice) { fail(); return }
  texts.forEach(t => speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(t), { voice, lang: 'ko-KR', rate: .95 })))
}
type Step = 'cover' | 'judge' | 'clue' | 'reveal' | 'stopped'

/** 건네는 동안 화면을 통째로 덮는다. 원래 순서와 질문 대응은 답한 뒤에만 나온다. */
export default function HandOver({ sentences, questions, onDone }: { sentences: [string, string]; questions: [string, string]; onDone: (v: Verdict | null) => void }) {
  const box = useRef<HTMLDialogElement>(null), head = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState<Step>('cover')
  const [swap] = useState(() => crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 1)
  const [pick, setPick] = useState<0 | 1 | null>(null), [clue, setClue] = useState<string | null>(null)
  const [mute, setMute] = useState(false)
  const shown = swap ? [sentences[1], sentences[0]] : sentences, truth = swap ? 1 : 0

  useEffect(() => {
    const d = box.current!
    d.showModal()
    history.pushState({ malbakkum: 'hand' }, '')
    const back = () => setStep(s => (s === 'reveal' ? s : 'stopped'))
    window.addEventListener('popstate', back)
    return () => { window.removeEventListener('popstate', back); if (d.open) d.close(); if (canSpeak()) speechSynthesis.cancel() }
  }, [])
  useEffect(() => { head.current?.focus() }, [step])
  const kind: Verdict['kind'] = pick === null ? 'unsure' : pick === truth ? 'match' : 'miss'
  const finish = (v: Verdict | null) => { if (history.state?.malbakkum === 'hand') history.back(); onDone(v) }

  const lines = (tap: boolean) => shown.map((s, i) => (
    <div key={i} className={css.card} data-card={i}>
      <b>{i ? '둘째 문장' : '첫째 문장'}</b>
      <p className={css.sentence}>{tap ? segments(s).map((w, j) => (w.key ? <button key={j} className={css.word} onClick={() => { setClue(w.text); setStep('reveal') }}>{w.text}</button> : <span key={j}>{w.text}</span>)) : s}</p>
    </div>
  ))
  const h = (t: string) => <h2 ref={head} tabIndex={-1}>{t}</h2>
  return (
    <dialog ref={box} className={css.hand} aria-label="상대에게 건네기" onCancel={e => { e.preventDefault(); setStep(s => (s === 'reveal' ? s : 'stopped')) }}>
      <div className={css.handIn}>
        {step === 'cover' && <>{h('화면을 옆 사람에게 건네세요')}<p>받은 분은 두 문장을 읽고, 각각 누구에게 한 말인지 맞혀 봅니다. 말한 사람은 힌트를 주지 않습니다.</p><div className="row"><button className="btn" onClick={() => setStep('judge')}>받았어요, 문장 보기</button><button className="text" onClick={() => finish(null)}>건네지 않기</button></div></>}
        {step === 'judge' && <>{h('첫째 문장은 누구에게 한 말일까요?')}{lines(false)}<div><button className="btn line" onClick={() => (canSpeak() ? speak([`첫째 문장. ${shown[0]}`, `둘째 문장. ${shown[1]}`], () => setMute(true)) : setMute(true))}>소리로 듣기</button><p className="note" role="status">{mute ? '이 기기에는 한국어 목소리가 없어 읽어 드리지 못합니다. 눈으로 읽고 골라 주세요.' : ''}</p></div><div className={css.choices}>
          {questions.map((q, i) => <button key={i} className={css.choice} onClick={() => { setPick(i as 0 | 1); setStep('clue') }} data-pick={i}><span>{q}</span></button>)}
          <button className="btn line" onClick={() => { setPick(null); setStep('clue') }}>구분이 안 돼요</button></div></>}
        {step === 'clue' && <>{h('어떤 말을 듣고 그렇게 생각했나요?')}<p>결정적인 단어 하나를 누르세요.</p>{lines(true)}<button className="text" onClick={() => { setClue(null); setStep('reveal') }}>고를 말이 없어요</button></>}
        {step === 'reveal' && <>{h(kind === 'match' ? '말한 사람의 의도와 같습니다' : kind === 'miss' ? '말한 사람의 의도와 반대입니다' : '구분되지 않는 두 문장이었습니다')}
          <dl className={css.truth}>{shown.map((s, i) => <div key={i}><dt>{s}</dt><dd>{questions[i === 0 ? truth : 1 - truth]}</dd></div>)}</dl>
          {clue && <p>판단에 쓴 말: <b>{clue}</b></p>}<p className="note">정답 여부는 한 사람에게 어떻게 들렸는지만 보여 줍니다.</p>
          <button className="btn" onClick={() => finish({ kind, clue })}>말한 사람에게 돌려주기</button></>}
        {step === 'stopped' && <>{h('건네기를 멈췄습니다')}<p>말한 사람에게 화면을 돌려주세요. 이번 답은 남기지 않습니다.</p><button className="btn" onClick={() => finish(null)}>돌려받았어요</button></>}
      </div>
    </dialog>
  )
}
