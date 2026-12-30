'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { josa } from '@/core/books.mjs'
import { ASKS } from '@/core/sparks.mjs'
import { asleep, count, heard } from '@/core/words.mjs'
import type { StageBook } from '@/lib/data'
import { genrank, num, shortDay, SITE, bookPath } from '@/lib/site'
import { drawSheet } from '@/lib/sheet'
import { keepTalk, pack, split, unpack } from '@/lib/talks'
import Bring from './Bring'
import Mic, { type Spoken } from './Mic'
import Seats from './Seats'
import { ding, snore } from './Snore'
import css from './Stage.module.css'

type Open = { line: number; word?: string; ask: number; own?: boolean } | null
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 책 한 권의 객석. 내 대본을 바꾸면 누가 자고 누가 깨는지 그 자리에서 다시 센다. */
export default function Stage({ book: b, first, week, intros, never, when = '' }: { book: StageBook; first: string[]; week: string; intros: number; never: Record<string, number>; when?: string }) {
  const n = b.seats.length
  const [lines, setLines] = useState(first), [mine, setMine] = useState(false), [open, setOpen] = useState<Open>(null), [picked, setPicked] = useState<number | null>(null)
  const [live, setLive] = useState<string | null>(null), [spoken, setSpoken] = useState<Spoken | null>(null), [sound, setSound] = useState(false), [note, setNote] = useState(''), [paste, setPaste] = useState<string | null>(null), [from, setFrom] = useState(false), [mic, setMic] = useState(false)
  const [fresh, setFresh] = useState<number[]>([]), timer = useRef<ReturnType<typeof setTimeout>>(undefined), hall = useRef<HTMLDivElement>(null), field = useRef<HTMLTextAreaElement>(null)
  const maskOf = useCallback((t: string) => asleep(t, b.words, b.name), [b]), mask = useMemo(() => maskOf(live ?? lines.join(' ')), [maskOf, live, lines])
  const asleepNow = count(mask), awakeNow = n - asleepNow, worst = useMemo(() => [...new Map(heard(lines.join(' '), b.words, b.name).map(h => [h.word.s, h.word])).values()].sort((x, y) => count(y.b) - count(x.b))[0], [lines, b])
  /** 대본 그대로일 때 자는 사람. 듣는 동안 아래 칸이 들썩이지 않게 이 값으로 정한다. */
  const still = useMemo(() => count(maskOf(lines.join(' '))), [maskOf, lines])
  const see = () => { const r = hall.current?.getBoundingClientRect(); if (r && (r.top < 0 || r.top > innerHeight * .35)) hall.current?.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }) }
  const seatsOf = (m: number) => Array.from({ length: n }, (_, i) => i).filter(i => m & (2 ** i))
  /** 대본을 바꾸고, 새로 깬 자리를 튀어 오르게 한다 */
  const change = (next: string[]) => { const was = maskOf(lines.join(' ')), now = maskOf(next.join(' ')), up = was & ~now; setFresh(seatsOf(up)); setLines(next); setMine(true); setSpoken(null); setNote(''); if (up) { navigator.vibrate?.(18); if (sound) ding() } else if (sound && now & ~was) snore(.8) }
  const stop = () => { clearTimeout(timer.current); setLive(null) }
  useEffect(() => () => clearTimeout(timer.current), [])
  /** 친구가 보낸 대본으로 열렸을 때 */
  useEffect(() => { const take = () => { const t = unpack(location.hash); if (t) { setLines(t); setMine(true); setFrom(true) } }; const id = setTimeout(take, 0); addEventListener('hashchange', take); return () => { clearTimeout(id); removeEventListener('hashchange', take) } }, [])
  /** 다 깬 객석에서 시작해 한 어절씩 들려준다 */
  const play = (pace: number, done?: () => void) => {
    const words = lines.join(' ').split(' '); let i = 0; clearTimeout(timer.current); setFresh([]); setOpen(null); setLive(''); see()
    const step = () => { i++; const t = words.slice(0, i).join(' '), more = maskOf(t) & ~maskOf(words.slice(0, i - 1).join(' ')); setLive(t); if (sound && more) snore(Math.min(1, .3 + count(more) / 12)); timer.current = setTimeout(i < words.length ? step : () => { setLive(null); done?.() }, i < words.length ? Math.max(140, words[i].length * pace) : 900) }
    timer.current = setTimeout(step, 700)
  }
  const show = (o: Open) => { flushSync(() => { setOpen(o); setPicked(null) }); if (o?.own) { field.current?.focus({ preventScroll: true }); field.current?.setSelectionRange(field.current.value.length, field.current.value.length) } document.querySelector('[data-swap]')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }) }
  const swap = (i: number, text: string) => { change(lines.map((l, k) => (k === i ? text : l))); setOpen(null) }
  const url = () => `${SITE}${bookPath(b.slug)}#t=${pack(lines)}`
  const copy = async (t: string, ok: string) => { try { await navigator.clipboard.writeText(t); setNote(ok) } catch { setNote('복사 권한이 없어 복사하지 못했습니다.') } }
  const share = async () => { if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `『${b.name}』 1분 소개`, text: `${n}명 중 ${awakeNow}명이 깨어 있습니다. 당신은 몇 명 깨울 수 있나요?`, url: url() }) } catch { /* 공유창을 닫음 */ } return } copy(url(), '대본이 든 주소를 복사했습니다. 받은 사람은 같은 객석에서 이어 바꿀 수 있습니다.') }
  const save = async () => { try { const blob = await drawSheet({ name: b.name, lines, awake: Array.from({ length: n }, (_, i) => !(mask & (2 ** i))), of: n, week: shortDay(week) }), href = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href, download: 'malbakkum.png' }).click(); setTimeout(() => URL.revokeObjectURL(href), 2000); setNote('그림을 저장했습니다.') } catch { setNote('이 브라우저에서는 그림을 만들지 못했습니다.') } }
  const keep = () => setNote(keepTalk({ slug: b.slug, name: b.name, lines, awake: awakeNow, of: n, week, at: new Date().toISOString() }) ? '이 브라우저에 남겼습니다. 새 측정 판이 나오면 다시 재 볼 수 있습니다.' : '이 브라우저는 저장을 막아 두었습니다. 복사해 두세요.')
  const obj = josa(b.name, '을', '를'), seat = picked === null ? null : b.seats[picked], bit = picked === null ? 0 : 2 ** picked, talking = live !== null
  const head = talking ? `${n}명 중 ${asleepNow}명이 잠들었습니다` : asleepNow === 0 ? `${n}명이 모두 깨어 있습니다` : asleepNow > n / 2 ? `『${b.name}』${obj} 이렇게 소개하면 ${asleepNow === n ? `${n}명이 모두` : `${n}명 중 ${asleepNow}명이`} 잡니다` : `${n}명 중 ${awakeNow}명이 깨어 있습니다`
  /** 문장 속에서 객석이 이미 한 말만 누를 수 있게 한다 */
  const pieces = (text: string, i: number) => { let at = 0; const out: React.ReactNode[] = [], t = text.normalize('NFC'); for (const h of heard(t, b.words, b.name)) { out.push(t.slice(at, h.at)); out.push(<button key={h.at} className={css.stale} onClick={() => show({ line: i, word: h.word.s, ask: Math.max(0, i - 1) % ASKS.length })} data-stale={count(h.word.b)} aria-label={`${t.slice(h.at, h.end)}, ${count(h.word.b)}명이 이미 한 말. 바꾸기`}>{t.slice(h.at, h.end)}<sup>{count(h.word.b)}명</sup></button>); at = h.end } out.push(t.slice(at)); return out }
  const w = open?.word ? b.words.find(x => x.s === open.word) : null

  return (
    <section className={css.stage} aria-labelledby="say" data-stage data-asleep={asleepNow} data-mine={mine ? '' : undefined}>
      <div className={css.top}>
        <p className={css.what}>{when && <b>{when} </b>}{from ? '받은 대본입니다. 잠든 사람을 이어서 깨워 보세요.' : '내일 책을 소개하나요? AI가 이미 한 말을 내 이야기로 바꿔 객석을 깨우세요.'}</p>
        <h1 id="say" aria-live="polite">{head}</h1>
      </div>
      <div className={css.hall} ref={hall}>
        <Seats n={n} awake={i => !(mask & (2 ** i))} picked={picked} onPick={i => { setPicked(picked === i ? null : i); setOpen(null) }} fresh={talking ? [] : fresh} />
        <div className={css.seat} role="status">{seat ? (
          <div data-who>
            <p><b>{(picked ?? 0) + 1}번 자리.</b> <a href={genrank.question(seat.slug)}>“{seat.text}”</a>에 답하며 이 책을 소개한 AI의 답 한 편입니다. {shortDay(seat.week)} 측정 주.</p>
            <p>이 답이 한 말: {b.words.filter(x => x.b & bit).slice(0, 7).map(x => x.f).join(', ')}</p>
          </div>
        ) : <p>{talking ? live || '객석이 모두 깨어 있습니다. 말하기를 시작합니다.' : '관객 한 명은 이 책을 추천한 AI의 답 한 편입니다. 자기가 한 말을 들으면 잠듭니다.'}</p>}</div>
      </div>
      <div className={css.desk}>
        <ol className={css.script} aria-label="내 대본">{lines.map((l, i) => (
          <li key={i} data-line={i}>
            <p>{pieces(l, i)}{!heard(l, b.words, b.name).length && i > 0 && <button className={css.fix} onClick={() => show({ line: i, ask: (i - 1) % ASKS.length, own: true })} aria-label={`${i + 1}번째 문장 고치기`}>고치기</button>}</p>
            {open?.line === i && (
              <div className={css.swap} data-swap>
                <p>{w ? <><b>‘{w.f}’</b> {count(w.b)}명이 이미 한 말입니다.</> : '이 문장을 바꿉니다.'} <b>정말 있었던 일</b>로 바꿔 보세요.</p>
                <div className={css.asks} role="tablist" aria-label="무엇을 떠올릴까요">{ASKS.map((a, k) => <button key={a.ask} role="tab" aria-selected={!open.own && open.ask === k} onClick={() => setOpen({ ...open, ask: k, own: false })}>{a.ask}</button>)}<button role="tab" aria-selected={!!open.own} onClick={() => show({ ...open, own: true })}>직접 쓰기</button></div>
                {open.own ? (
                  <form onSubmit={e => { e.preventDefault(); const v = field.current?.value.trim(); if (v) swap(i, v) }}><textarea ref={field} rows={2} maxLength={160} defaultValue={mine ? l : ''} placeholder="그날 있었던 일을 한 문장으로" aria-label="바꿀 문장" /><button className="btn">이 문장으로 바꾸기</button></form>
                ) : <ul className={css.sparks}>{ASKS[open.ask].sparks.map(s => <li key={s.word}><button onClick={() => swap(i, s.line)} data-spark={s.word}><b>{s.word}</b><span>AI는 {never[s.word]}번</span></button></li>)}</ul>}
                <p className={css.small}>AI가 책을 소개한 {num(intros)}편에서 센 횟수입니다.</p>
                <button className={css.shut} onClick={() => setOpen(null)}>닫기</button>
              </div>
            )}
          </li>
        ))}</ol>
        <div className={css.act}>
          {talking && !mic ? <button className="btn" onClick={stop}>그만 듣기</button> : !talking && still > n / 3 && worst ? <button className="btn" onClick={() => { const i = lines.findIndex(l => heard(l, b.words, b.name).some(h => h.word.s === worst.s)); show({ line: i, word: worst.s, ask: Math.max(0, i - 1) % ASKS.length }) }} data-next>가장 많이 재운 말 ‘{worst.f}’ 바꾸기</button> : null}
          {!talking && <button className="btn line" onClick={() => play(70)} data-play>객석에 들려주기</button>}
          <button className={css.sound} aria-pressed={sound} onClick={() => { setSound(!sound); if (!sound) snore(.7) }}>{sound ? '코 고는 소리 끄기' : '코 고는 소리 켜기'}</button>
        </div>
        <Mic onText={t => { clearTimeout(timer.current); setFresh([]); setLive(t); if (!mic) { setMic(true); setOpen(null); see() } }} onFail={() => { setMic(false); setLive(null) }} onDone={s => { setMic(false); setLive(null); setSpoken(s) }} onSilent={() => play(190, () => setSpoken({ text: lines.join(' '), secs: Math.round(lines.join('').length * .19), silent: true }))} ready={still <= n / 3} />
        {spoken && <Report spoken={spoken} book={b} />}
        {(still <= n / 3 || spoken) && <Bring name={b.name} lines={lines} url={url} />}
        <div className={css.tools}>
          <button onClick={share} data-share>이 객석 보내기</button><button onClick={save} data-save>그림으로 저장</button><button onClick={keep} data-keep>대본 남겨 두기</button><button onClick={() => setPaste(paste === null ? '' : null)} aria-expanded={paste !== null} data-paste>내 대본 붙여 넣기</button>{mine && <button onClick={() => { change(first); setMine(false); setFrom(false); setOpen(null); history.replaceState(null, '', location.pathname) }}>처음으로</button>}
        </div>
        {paste !== null && <form className={css.paste} onSubmit={e => { e.preventDefault(); const t = split(paste); if (t.length) { change(t); setPaste(null); setOpen(null); see() } else setNote('붙여 넣은 글이 비어 있습니다.') }}><textarea rows={5} value={paste} onChange={e => setPaste(e.target.value)} maxLength={1200} placeholder={`『${b.name}』${obj} 소개하는 대본을 붙여 넣으세요. AI가 써 준 것도 좋습니다.`} aria-label="내 대본" /><button className="btn">객석에 앉은 사람에게 들려주기</button><p className={css.small}>글은 서버로 보내지 않고 이 화면에서만 셉니다.</p></form>}
        <p className={css.said} role="status">{note}</p>
      </div>
    </section>
  )
}

/** 말한 뒤의 기록. 말솜씨를 매기지 않고 겹친 말만 센다. */
function Report({ spoken: s, book: b }: { spoken: Spoken; book: StageBook }) {
  const n = b.seats.length, hit = [...new Map(heard(s.text, b.words, b.name).map(h => [h.word.s, h.word])).values()].sort((x, y) => count(y.b) - count(x.b)), z = count(asleep(s.text, b.words, b.name))
  return (
    <div className={css.report} data-report>
      <p><b>{n}명 중 {n - z}명이 끝까지 깨어 있었습니다.</b> {s.silent ? `소리 내어 읽으면 약 ${s.secs}초입니다.` : `${s.secs}초 동안 말했습니다.`} {s.secs > 60 ? '1분을 넘겼으니 한 문장을 빼 보세요.' : `1분까지 ${60 - s.secs}초 남았습니다.`}</p>
      {hit.length > 0 && <p>많이 재운 말: {hit.slice(0, 3).map(w => `‘${w.f}’ ${count(w.b)}명`).join(', ')}</p>}
      {!s.silent && s.text && <p className={css.small}>알아들은 말: {s.text}</p>}
    </div>
  )
}
