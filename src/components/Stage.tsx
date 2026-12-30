'use client'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { josa } from '@/core/books.mjs'
import { person } from '@/core/crowd.mjs'
import { ASKS, CLOSE } from '@/core/sparks.mjs'
import { asleep, count, heard } from '@/core/words.mjs'
import type { StageBook } from '@/lib/data'
import { genrank, num, shortDay, SITE, bookPath } from '@/lib/site'
import { drawSheet } from '@/lib/sheet'
import { keepTalk, pack, split, unpack } from '@/lib/talks'
import Bring from './Bring'
import Mic, { type Spoken } from './Mic'
import Seats from './Seats'
import { ding, snore, speak } from './Snore'
import css from './Stage.module.css'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/**
 * 책 한 권의 객석. 순서는 하나다.
 * 1) AI가 써 준 소개에 객석이 잠든다 → 2) 관객이 한 가지씩 묻고, 대답이 AI의 문장을 한 줄씩 밀어낸다 → 3) 대답이 모여 대본이 된다.
 */
export default function Stage({ book: b, first, week, intros, never }: { book: StageBook; first: string[]; week: string; intros: number; never: Record<string, number> }) {
  const n = b.seats.length, [open, ...ai] = first
  /** 질문마다 내 대답. null은 아직, 빈 글은 건너뜀. */
  const [mine, setMine] = useState<(string | null)[]>(() => ai.map(() => null)), [draft, setDraft] = useState(''), [final, setFinal] = useState<string[] | null>(null)
  const [live, setLive] = useState<string | null>(null), [demo, setDemo] = useState(false), [spoken, setSpoken] = useState<Spoken | null>(null), [asker, setAsker] = useState({ seat: 0, up: -1 })
  const [picked, setPicked] = useState<number | null>(null), [sound, setSound] = useState(false), [note, setNote] = useState(''), [paste, setPaste] = useState<string | null>(null), [from, setFrom] = useState(false), [edit, setEdit] = useState<number | null>(null), [fresh, setFresh] = useState<number[]>([])
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), hall = useRef<HTMLDivElement>(null), field = useRef<HTMLTextAreaElement>(null), asked = useRef<HTMLHeadingElement>(null)
  const maskOf = useCallback((t: string) => asleep(t, b.words, b.name), [b]), step = mine.findIndex(x => x === null)
  /** 지금 대본. 아직 대답하지 않은 줄은 AI의 문장이 그대로 있다. */
  const script = useMemo(() => final ?? [open, ...ai.map((l, i) => mine[i] ?? (i === step && draft.trim().length > 1 ? draft : l))].filter(Boolean), [final, open, ai, mine, step, draft])
  const mask = useMemo(() => maskOf(live ?? script.join(' ')), [maskOf, live, script]), z = count(mask), own = useMemo(() => count(maskOf(script.join(' '))), [maskOf, script]), worstCase = useMemo(() => count(maskOf(first.join(' '))), [maskOf, first])
  const words = (t: string) => [...new Map(heard(t, b.words, b.name).map(h => [h.word.s, h.word])).values()].sort((x, y) => count(y.b) - count(x.b))
  const seatsOf = (m: number) => Array.from({ length: n }, (_, i) => i).filter(i => m & (2 ** i))
  const see = () => { const r = hall.current?.getBoundingClientRect(); if (r && (r.top < 0 || r.top > innerHeight * .35)) hall.current?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }) }
  const stop = useCallback(() => { clearTimeout(timer.current); setLive(null); setDemo(false) }, [])

  /** 다 깬 객석에 한 어절씩 들려준다 */
  const play = useCallback((text: string, pace: number, done?: () => void) => {
    const w = text.split(' '); let i = 0; clearTimeout(timer.current); setFresh([]); setLive('')
    const go = () => { i++; setLive(w.slice(0, i).join(' ')); timer.current = setTimeout(i < w.length ? go : () => { setLive(null); done?.() }, i < w.length ? Math.max(110, w[i].length * pace) : 700) }
    timer.current = setTimeout(go, 500)
  }, [])
  /** 처음 열면 AI의 소개에 객석이 잠드는 것부터 보여 준다. 받은 대본이 있으면 그것부터. */
  const line = first.join(' ')
  useEffect(() => {
    const take = () => { const t = unpack(location.hash); if (!t) return false; clearTimeout(timer.current); setLive(null); setDemo(false); setFinal(t); setFrom(true); return true }
    const id = setTimeout(() => { if (!take() && !calm()) { setDemo(true); play(line, 45, () => setDemo(false)) } }, 0)
    addEventListener('hashchange', take); return () => { clearTimeout(id); clearTimeout(timer.current); removeEventListener('hashchange', take) }
  }, [play, line])

  const answer = (text: string) => {
    if (step < 0) return
    const next = mine.map((x, i) => (i === step ? text.trim().replace(/([가-힣])$/, '$1.') : x)), was = maskOf([open, ...ai.map((l, i) => mine[i] ?? l)].join(' ')), now = maskOf([open, ...ai.map((l, i) => next[i] ?? l)].join(' ')), up = seatsOf(was & ~now), awake = seatsOf(~now & (2 ** n - 1))
    const seat = up[step % (up.length || 1)] ?? awake[0] ?? asker.seat, last = next.every(x => x !== null)
    setMine(next); setDraft(''); setFresh(up); setAsker({ seat, up: up.length }); setPicked(null)
    if (up.length) navigator.vibrate?.(18)
    if (sound) { if (up.length) ding(); else snore(.6); if (!last) setTimeout(() => speak(ASKS[step + 1].ask), 500) }
    if (last) setFinal([open, ...(next as string[]).filter(Boolean), CLOSE])
    field.current?.blur(); setTimeout(() => { see(); asked.current?.focus({ preventScroll: true }) }, 60)
  }
  const back = () => { const i = step < 0 ? mine.length - 1 : step - 1; if (i < 0) return; setFinal(null); setDraft(mine[i] ?? ''); setMine(mine.map((x, k) => (k >= i ? null : x))); setFresh([]); setAsker({ seat: asker.seat, up: -1 }) }
  const restart = () => { stop(); setFinal(null); setMine(ai.map(() => null)); setDraft(''); setFrom(false); setSpoken(null); setEdit(null); setNote(''); setFresh([]); setAsker({ seat: 0, up: -1 }); history.replaceState(null, '', location.pathname); see() }

  const url = () => `${SITE}${bookPath(b.slug)}#t=${pack(script)}`
  const copy = async (t: string, ok: string) => { try { await navigator.clipboard.writeText(t); setNote(ok) } catch { setNote('복사 권한이 없어 복사하지 못했습니다.') } }
  const share = async () => { if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `『${b.name}』 30초 소개`, text: `AI 대본은 ${worstCase}명이 잤는데, 제 소개는 ${own}명이 잡니다.`, url: url() }) } catch { /* 공유창을 닫음 */ } return } copy(url(), '대본이 든 주소를 복사했습니다. 받은 사람도 같은 객석을 봅니다.') }
  const save = async () => { try { const blob = await drawSheet({ name: b.name, lines: script, awake: Array.from({ length: n }, (_, i) => !(mask & (2 ** i))), of: n, week: shortDay(week) }), href = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href, download: 'malbakkum.png' }).click(); setTimeout(() => URL.revokeObjectURL(href), 2000); setNote('그림을 저장했습니다.') } catch { setNote('이 브라우저에서는 그림을 만들지 못했습니다.') } }
  const keep = () => setNote(keepTalk({ slug: b.slug, name: b.name, lines: script, awake: n - z, of: n, week, at: new Date().toISOString() }) ? '이 브라우저에 남겼습니다. 첫 화면에서 다시 열 수 있습니다.' : '이 브라우저는 저장을 막아 두었습니다. 복사해 두세요.')

  const talking = live !== null, seat = picked === null ? null : b.seats[picked], bit = picked === null ? 0 : 2 ** picked, warn = words(draft)[0], secs = Math.max(5, Math.round(script.join('').length * .19))
  const nap = z === n ? `${n}명이 모두` : `${n}명 중 ${z}명이`, head = talking ? `${n}명 중 ${z}명이 잠들었습니다` : !final && step === 0 && !draft.trim() ? `『${b.name}』, AI처럼 소개하면 ${nap} 잡니다` : z === 0 ? `${n}명이 모두 깨어 있습니다` : `${n}명 중 ${n - z}명이 깨어 있습니다`
  const marked = (t: string) => { let at = 0; const out: React.ReactNode[] = []; for (const h of heard(t, b.words, b.name)) { out.push(t.slice(at, h.at), <mark key={h.at}>{t.slice(h.at, h.end)}<sup>{count(h.word.b)}명</sup></mark>); at = h.end } out.push(t.slice(at)); return out }

  return (
    <section className={css.stage} aria-labelledby="say" data-stage data-asleep={z} data-step={final ? 'done' : step + 1} data-demo={demo ? '' : undefined}>
      <div className={css.top}><h1 id="say" aria-live={demo ? 'off' : 'polite'}>{head}</h1></div>
      <div className={css.hall} ref={hall}>
        <Seats n={n} awake={i => !(mask & (2 ** i))} picked={picked} onPick={i => setPicked(picked === i ? null : i)} fresh={talking ? [] : fresh} />
        <div className={css.seat}>{seat ? (
          <div data-who role="status">
            <p><b>{(picked ?? 0) + 1}번 관객</b>은 <a href={genrank.question(seat.slug)}>“{seat.text}”</a>에 이 책을 추천한 AI의 답입니다. {shortDay(seat.week)} 측정 주.</p>
            <p>이미 한 말: {b.words.filter(x => x.b & bit).slice(0, 7).map(x => x.f).join(', ')}</p>
          </div>
        ) : <p>관객은 이 책을 추천한 AI의 답 {n}편입니다. 자기가 한 말을 들으면 잡니다.</p>}
          <button className={css.sound} aria-pressed={sound} onClick={() => { setSound(!sound); if (!sound) snore(.7) }}>{sound ? '소리 끄기' : '소리 켜기'}</button></div>
      </div>

      <div className={css.desk}>
        {demo ? (
          <div className={css.demo}>
            <p className={css.by}>AI가 써 준 소개</p><p className={css.speech} aria-hidden="true">{live || ' '}</p>
            <button className="btn line" onClick={stop} data-skip>바로 시작하기</button>
          </div>
        ) : !final ? (
          <form className={css.ask} data-ask={step + 1} onSubmit={e => { e.preventDefault(); if (draft.trim()) answer(draft) }}>
            <ol className={css.steps} aria-label={`질문 ${ASKS.length}개 중 ${step + 1}번째`}>{ASKS.map((a, i) => <li key={a.ask} data-now={i === step ? '' : undefined} data-past={i < step ? '' : undefined} />)}</ol>
            <div className={css.asker}>
              <svg viewBox="2 -10 96 104" aria-hidden="true" dangerouslySetInnerHTML={{ __html: person(asker.seat, asker.up >= 0) }} />
              <div>
                <p>{asker.up < 0 ? '음냐, 그 얘긴 제가 벌써 했는데요.' : asker.up ? `${asker.up}명이 깼어요! 그 얘긴 처음 들어요.` : '계속 듣고 있어요.'}</p>
                <h2 ref={asked} tabIndex={-1}>{ASKS[step].ask}</h2>
              </div>
            </div>
            <textarea ref={field} rows={2} maxLength={120} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && draft.trim()) { e.preventDefault(); answer(draft) } }} placeholder={ASKS[step].hint} aria-label="내 대답" />
            <p className={css.warn} role="status" data-warn={warn ? '' : undefined}>{warn ? <><b>‘{warn.f}’</b>에 {count(warn.b)}명이 다시 좁니다. AI가 많이 쓴 말이에요.</> : draft.trim() ? '이 객석을 재우는 말이 없어요.' : `떠오르지 않으면 하나 눌러 내 일로 고쳐 쓰세요. 횟수는 AI의 책 소개 ${num(intros)}편에서 셌어요.`}</p>
            {!draft && <ul className={css.examples} aria-label="대답의 예">{ASKS[step].sparks.slice(0, 4).map(s => <li key={s.word}><button type="button" onClick={() => { setDraft(s.line); setTimeout(() => field.current?.focus({ preventScroll: true }), 0) }} data-spark={s.word}>{s.word}<span>AI는 {never[s.word]}번</span></button></li>)}</ul>}
            <button className="btn" disabled={!draft.trim()} data-answer>대답하기</button>
            <div className={css.also}><Mic plain label="말로 대답하기" onText={t => setDraft(t.slice(0, 120))} onDone={() => {}} onFail={() => {}} /><button type="button" className={css.link} onClick={() => answer('')} data-pass>건너뛰기</button>{step > 0 ? <button type="button" className={css.link} onClick={back}>앞 질문으로</button> : <button type="button" className={css.link} onClick={() => setPaste(paste === null ? '' : null)} aria-expanded={paste !== null} data-paste>이미 쓴 대본이 있어요</button>}</div>
            <p className={css.instead}>AI라면 이렇게 말했을 자리입니다. <s>{ai[step]}</s></p>
          </form>
        ) : (
          <div className={css.done} data-done>
            <h2 ref={asked} tabIndex={-1}>{from ? '받은 소개입니다' : `${secs}초 소개가 완성됐습니다`}</h2>
            <dl className={css.versus}><div><dt>AI가 써 준 소개</dt><dd>{worstCase}명이 잡니다</dd></div><div data-mine><dt>{from ? '이 소개' : '내 소개'}</dt><dd>{own ? `${own}명${own < worstCase ? '만' : '이'} 잡니다` : '모두 듣습니다'}</dd></div></dl>
            <ol className={css.script} aria-label="내 대본">{script.map((l, i) => (
              <li key={i} data-line={i}>{edit === i ? (
                <form onSubmit={e => { e.preventDefault(); const v = field.current?.value.trim(); setFinal(script.flatMap((x, k) => (k === i ? (v ? [v] : []) : [x]))); setEdit(null) }}><textarea ref={field} rows={2} maxLength={160} defaultValue={l} aria-label={`${i + 1}번째 문장`} autoFocus /><button className="btn">이 문장으로 바꾸기</button></form>
              ) : <div className={css.row}><p>{marked(l)}</p><button className={css.link} onClick={() => setEdit(i)} aria-label={`${i + 1}번째 문장 고치기`}>고치기</button></div>}</li>
            ))}</ol>
            {talking && spoken === null && <p className={css.warn} role="status">객석이 듣고 있습니다.</p>}
            <Mic label="소리 내어 한 번 해 보기" onText={t => { clearTimeout(timer.current); setFresh([]); setSpoken(null); if (live === null) see(); setLive(t) }} onFail={() => setLive(null)} onDone={s => { setLive(null); setSpoken(s) }} onSilent={() => { see(); play(script.join(' '), 190, () => setSpoken({ text: script.join(' '), secs, silent: true })) }} />
            {spoken && <Report spoken={spoken} book={b} />}
            <Bring name={b.name} lines={script} url={url} />
            <div className={css.also}><button className={css.link} onClick={() => copy(script.join('\n'), '대본을 복사했습니다.')} data-copy>대본 복사</button><button className={css.link} onClick={share} data-share>객석째 보내기</button><button className={css.link} onClick={save} data-save>그림으로 저장</button><button className={css.link} onClick={keep} data-keep>이 브라우저에 남기기</button><button className={css.link} onClick={restart} data-again>{from ? '나도 질문 받기' : '처음부터 다시'}</button></div>
          </div>
        )}
        {paste !== null && !final && <form className={css.paste} onSubmit={e => { e.preventDefault(); const t = split(paste); if (t.length) { setFinal(t); setPaste(null); see() } else setNote('붙여 넣은 글이 비어 있습니다.') }}><textarea rows={5} value={paste} onChange={e => setPaste(e.target.value)} maxLength={1200} placeholder={`『${b.name}』${josa(b.name, '을', '를')} 소개하는 대본을 붙여 넣으세요. AI가 써 준 것도 좋습니다.`} aria-label="내 대본" /><button className="btn">객석에 들려주기</button></form>}
        <p className={css.said} role="status">{note}</p>
        <p className={css.small}>대본은 서버로 보내지 않습니다. <Link href="/books">다른 책 고르기</Link></p>
      </div>
    </section>
  )
}

/** 말한 뒤의 기록. 말솜씨를 매기지 않고 겹친 말만 센다. */
function Report({ spoken: s, book: b }: { spoken: Spoken; book: StageBook }) {
  const n = b.seats.length, hit = [...new Map(heard(s.text, b.words, b.name).map(h => [h.word.s, h.word])).values()].sort((x, y) => count(y.b) - count(x.b)), z = count(asleep(s.text, b.words, b.name))
  return (
    <div className={css.report} data-report role="status">
      <p><b>{n}명 중 {n - z}명이 끝까지 들었습니다.</b> {s.silent ? `소리 내어 읽으면 약 ${s.secs}초입니다.` : `${s.secs}초 동안 말했습니다.`}</p>
      {hit.length > 0 && <p>재운 말: {hit.slice(0, 3).map(w => `‘${w.f}’ ${count(w.b)}명`).join(', ')}</p>}
      {!s.silent && s.text && <p className={css.small}>알아들은 말: {s.text}</p>}
    </div>
  )
}
