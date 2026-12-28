'use client'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Edition, Pair } from '@/core/edition.mjs'
import Link from 'next/link'
import { contextByKey } from '@/core/contexts.mjs'
import { openerOf } from '@/core/select.mjs'
import { findingOf, leadOf } from '@/core/finding.mjs'
import { fold, type Segment } from '@/core/text.mjs'
import { drawSheet } from '@/lib/sheet'
import { parse, snapshot, store } from '@/lib/saved'
import { markToday } from '@/lib/days'
import { tintOf } from '@/lib/tint'
import { bookPath, genrank, playPath, WHAT_ONE } from '@/lib/site'
import { Source } from './bits'
import { Origin, Seats, Strip } from './Finding'
import Fresh from './Fresh'
import HandOver, { type Verdict } from './HandOver'
import css from './Practice.module.css'

type Two<T> = [T, T]
const MAX = 120
const SAMPLE: Two<string> = ['이 책은 재미있고 유익해서 꼭 추천합니다.', '이 책은 재미있고 유익해서 꼭 추천합니다.']
const put = <T,>(t: Two<T>, i: number, v: T): Two<T> => (i ? [t[0], v] : [v, t[1]])
export const Seat = ({ i, turn = false }: { i: number; turn?: boolean }) => <span className={`${css.seat} ${i ? css.seatB : ''} ${turn ? css.turn : ''}`} aria-hidden="true">{'가나'[i]}</span>

export type Next = { book: string; path: string } | null
const STEPS = ['고르기', '쓰기', '접기', '고치기', '확인받기']

export default function Practice({ edition, pair, site, next = null, home = false }: { edition: Edition; pair: Pair; site: string; next?: Next; home?: boolean }) {
  const finding = useMemo(() => findingOf(pair), [pair])
  const opener = useMemo(() => openerOf(pair), [pair])
  const sides = [pair.a, pair.b], near = [pair.neighborA, pair.neighborB]
  const [guess, setGuess] = useState<'a' | 'b' | 'both' | null>(null)
  const [writing, setWriting] = useState(!opener)
  const [compare, setCompare] = useState(false)
  const [first, setFirst] = useState<Two<string>>(['', ''])
  const [revised, setRevised] = useState<Two<string | null>>([null, null])
  const [shown, setShown] = useState(false)
  const [sample, setSample] = useState(false)
  const [handing, setHanding] = useState(false)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [folded, setFolded] = useState(false), [kept, setKept] = useState(false)
  const start = useRef<HTMLHeadingElement>(null), write = useRef<HTMLHeadingElement>(null), result = useRef<HTMLHeadingElement>(null), reveal = useRef<HTMLParagraphElement>(null)
  const now: Two<string> = [revised[0] ?? first[0], revised[1] ?? first[1]]
  const ready = !!fold(first[0], first[1])
  const step = verdict || kept ? 5 : folded ? (revised.some(r => r !== null) ? 4 : 3) : shown ? 2 : writing ? 1 : 0
  const go = (r: React.RefObject<HTMLElement | null>) => requestAnimationFrame(() => { r.current?.focus({ preventScroll: true }); r.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) })
  const edit = (i: number, v: string) => { setFirst(t => put(t, i, v)); setShown(false); setRevised([null, null]); setVerdict(null); setFolded(false); setKept(false); if (sample) setSample(false) }
  const restart = () => { setGuess(null); setWriting(!opener); setCompare(false); setFirst(['', '']); setRevised([null, null]); setShown(false); setSample(false); setVerdict(null); setFolded(false); setKept(false); go(start) }

  return (
    <div className={css.play} data-practice style={{ '--a': tintOf(pair.a.context), '--b': tintOf(pair.b.context) } as React.CSSProperties}>
      <section className={css.scene} aria-labelledby="book">
        <p className={css.what}>{WHAT_ONE}</p>
        <div className={css.cover}>
          <h1 id="book" ref={start} tabIndex={-1} className={css.title}>{pair.book.name}</h1>
        </div>
        <div className={css.stage}>
          <p className={css.finding} data-finding>{leadOf(pair)}</p>
          {opener ? (
            <>
              <blockquote className={css.line}>“{opener.line}”</blockquote>
              <p className={css.ask}>이 첫마디는 어느 독자를 위해 썼을까요?</p>
              <div className={css.choices} role="group" aria-label="독자 고르기">
                {sides.map((s, i) => { const k = i ? 'b' : 'a'; return (
                  <button key={k} className={css.choice} aria-pressed={guess === k} onClick={() => { setGuess(k); go(reveal) }} data-choice={k} style={{ '--tone': `var(--${k})` } as React.CSSProperties}><Seat i={i} turn={guess !== null} /><span>{s.text}<Strip side={s} /></span></button>
                ) })}
                <button className={`text ${css.both}`} aria-pressed={guess === 'both'} onClick={() => { setGuess('both'); go(reveal) }}>두 쪽 다 가능해요</button>
              </div>
            </>
          ) : (
            <ul className={css.choices}>{sides.map((s, i) => <li key={s.slug} className={css.plain}><Seat i={i} /><span>{s.text}</span></li>)}</ul>
          )}
          <div className={css.origin}><p className="note">한 칸이 AI에 한 번 물은 것입니다. 이 책이 나온 만큼 칸이 찼습니다.</p><Origin edition={edition} pair={pair} /><Source edition={edition} compact /><Fresh edition={edition.edition} /></div>
        </div>
      </section>

      {opener && guess && (
        <p ref={reveal} tabIndex={-1} className={css.answer} role="status">
          {guess === opener.side ? '쓴 사람의 의도와 같습니다. ' : guess === 'both' ? '두 쪽 모두에게 통할 수 있습니다. ' : '쓴 사람의 의도와는 다릅니다. 그렇게 들렸다면 그것도 단서입니다. '}
          {contextByKey(pair[opener.side].context).label}를 떠올리며 쓴 연습용 예문이고, 책 내용이나 AI의 답변이 아닙니다.
        </p>
      )}

      {(guess || shown) && <ol className={css.steps} aria-label="연습 순서">{STEPS.map((s, i) => <li key={s} aria-current={i === Math.min(step, 4) ? 'step' : undefined} data-past={i < step ? '' : undefined}>{s}</li>)}</ol>}

      {(guess || writing) && (
        <section className={css.block} aria-labelledby="why">
          <h2 id="why">이 책이 나온 자리</h2>
          <p className={css.intro}>첫 질문은 {pair.a.n}번 중 {pair.a.hits}번, 둘째 질문은 {pair.b.n}번 중 {pair.b.hits}번 이 책을 답했습니다.</p>
          <details className={css.wide}><summary>답변 기록 자세히 보기</summary><div><p>{finding.kind !== 'rare' && finding.detail}</p><Seats pair={pair} synthetic={edition.synthetic} /></div></details>
        </section>
      )}

      {(guess || writing) && (
        <section className={css.block} aria-labelledby="proof">
          <h2 id="proof">같은 책, 다른 옆자리</h2>
          <p className={css.intro}>두 질문에 모두 나온 책이지만, 함께 나온 책은 다릅니다. 추천 목록이 갈리는 곳에서 말할 거리를 찾아보세요.</p>
          <div className={css.pair}>{sides.map((s, i) => { const n = near[i]; return (
            <article key={s.slug} className={css.proof} data-proof={i}>
              <h3 className={css.q}><Seat i={i} /><span>{edition.synthetic ? s.text : <a href={genrank.question(s.slug)}>{s.text}</a>}</span></h3>
              <p>{edition.synthetic ? pair.book.name : <a href={genrank.book(pair.book.slug)}>{pair.book.name}</a>} <b className={css.num}>{s.hits}/{s.n}</b></p>
              {n ? (
                <div className={css.slip}>
                  <p className="note">이 독자에게는 이 책도 함께 등장했어요</p>
                  <p className={css.near}>{edition.synthetic ? n.book.name : <a href={genrank.book(n.book.slug)}>{n.book.name}</a>} <b className={css.num}>{n.hits}/{n.n}</b></p>
                  <p className="note">반대쪽 질문: {n.other ? `${n.other.hits}/${n.other.n}, 기준 미달` : '집계 확인 불가'}</p>
                </div>
              ) : <p className="note">이쪽에서만 기준을 넘긴 다른 책은 없습니다.</p>}
            </article>
          ) })}</div>
          <Source edition={edition} />
          <p className="note">한쪽 질문에서만 기준({edition.rule.minTrials}번 이상 묻고 {edition.rule.minHits}번 이상 언급)을 넘긴 책입니다. {!pair.complete && '일부 모델의 집계가 없어 관측된 것만 더했습니다. '}말바꿈의 자체 계산이며 공식 순위가 아닙니다.</p>
          <div className="row">
            <button className="btn" onClick={() => { setWriting(true); go(write) }}>이번엔 내가 두 사람에게 말하기</button>
            {near.some(Boolean) && <button className="btn line" onClick={() => { setCompare(true); setWriting(true); go(write) }}>이 책과 비교해서 말하기</button>}
          </div>
        </section>
      )}

      {writing && (
        <section className={css.block} aria-labelledby="write">
          <h2 id="write" ref={write} tabIndex={-1}>두 사람에게 첫 문장 쓰기</h2>
          <p className={css.intro}>소리 내어 말해 본 뒤 핵심 한 문장만 적으세요. 시간을 재지 않아도 됩니다.</p>
          <Editors pair={pair} first={first} edit={edit} compare={compare} near={near} />
          <div className="row">
            <button className="btn" disabled={!ready} onClick={() => { setShown(true); go(result) }}>두 문장 나란히 보기</button>
            <button className="text" onClick={() => { setFirst(SAMPLE); setRevised([null, null]); setVerdict(null); setSample(true); setFolded(false); setKept(false); setShown(true); go(result) }}>연습 예문으로 먼저 보기</button>
            {!ready && <span className="note">두 문장을 모두 쓰면 열립니다.</span>}
          </div>
        </section>
      )}

      {shown && ready && (
        <Result key={first.join('\n')} headRef={result} pair={pair} edition={edition} first={first} revised={revised} now={now} sample={sample} site={site} verdict={verdict} next={next} folded={folded} kept={kept}
          onFold={v => { setFolded(v); if (v) markToday(pair.id) }} onKeep={() => setKept(true)}
          onRevise={(i, v) => { setRevised(t => put(t, i, v)); setVerdict(null) }} onHand={() => setHanding(true)} />
      )}
      {handing && <HandOver sentences={now} questions={[pair.a.text, pair.b.text]} onDone={v => { setHanding(false); if (v) setVerdict(v) }} />}
      {(guess || first.some(Boolean)) && <p className={css.again}><button className="text" onClick={restart} data-restart>이 문제 처음부터 다시</button>{home && <a href={playPath(edition.edition, pair.id)}>이 문제의 고정 주소</a>}</p>}
    </div>
  )
}

function Editors({ pair, first, edit, compare, near }: { pair: Pair; first: Two<string>; edit: (i: number, v: string) => void; compare: boolean; near: (Pair['neighborA'])[] }) {
  const id = useId(), boxes = useRef<(HTMLTextAreaElement | null)[]>([])
  return (
    <div className={css.pair}>{[pair.a, pair.b].map((s, i) => (
      <div key={s.slug} className={css.editor}>
        <label htmlFor={`${id}${i}`} className={css.q}><Seat i={i} /><span>{s.text}</span></label>
        {compare && near[i] && <p className={css.pin}>소개할 책 <b>{pair.book.name}</b>, 옆자리 책 <b>{near[i].book.name}</b>. 두 책을 읽어 봤다면, 오늘 이 책을 먼저 권할 이유 한 가지만 말해 보세요. 모르는 책이면 건너뛰어도 됩니다.</p>}
        <textarea id={`${id}${i}`} ref={e => { boxes.current[i] = e }} rows={3} maxLength={MAX} value={first[i]} onChange={e => edit(i, e.target.value)} placeholder={i ? '이 사람에게는 첫마디를 어떻게 바꿀까요?' : '이 사람에게 책을 건네며 할 첫마디'} />
        <Timer who={'가나'[i]} onEnd={() => boxes.current[i === 0 && first[0].trim() ? 1 : i]?.focus()} />
      </div>
    ))}</div>
  )
}

function Timer({ who, onEnd }: { who: string; onEnd: () => void }) {
  const [left, setLeft] = useState<number | null>(null), [on, setOn] = useState(false)
  const end = useRef(onEnd)
  useEffect(() => { end.current = onEnd })
  useEffect(() => {
    if (!on) return
    const until = Date.now() + (left ?? 20) * 1000
    const t = setInterval(() => { const s = Math.max(0, Math.ceil((until - Date.now()) / 1000)); setLeft(s); if (!s) { clearInterval(t); setOn(false); end.current() } }, 200)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 남은 시간은 시작할 때 한 번만 읽는다
  }, [on])
  const fresh = left === null || left === 0
  return (
    <div className={css.timer}>
      <button className="text" onClick={() => { if (fresh) setLeft(20); setOn(!on) }} aria-label={`${who} 독자에게 ${on ? '말하기 일시정지' : fresh ? '20초 말하기 시작' : '이어서 말하기'}`}>{on ? '일시정지' : fresh ? '20초 말하기 시작' : '이어서 말하기'}</button>
      {left !== null && <><span className={css.bar} aria-hidden="true"><i style={{ transform: `scaleX(${left / 20})` }} /></span><span role="timer" aria-live="off">{left}초</span></>}
      {left !== null && left > 0 && <button className="text" onClick={() => { setOn(false); setLeft(null) }}>그만 재기</button>}
      <span className="hidden" role="status">{left === 0 ? '20초가 지났습니다. 말한 핵심을 한 문장으로 적어 보세요.' : ''}</span>
    </div>
  )
}

function Words({ parts, folded }: { parts: Segment[]; folded: boolean }) {
  return <>{parts.map((s, i) => (s.shared ? <span key={i} className={css.shared} data-folded={folded}>{s.text}</span> : <span key={i}>{s.text}</span>))}</>
}

function Result({ headRef, pair, edition, first, revised, now, sample, site, verdict, next, folded, kept, onFold: setFolded, onKeep, onRevise, onHand }: {
  headRef: React.RefObject<HTMLHeadingElement | null>; pair: Pair; edition: Edition; first: Two<string>; revised: Two<string | null>; now: Two<string>; sample: boolean; site: string; verdict: Verdict | null
  next: Next; folded: boolean; kept: boolean; onFold: (v: boolean) => void; onKeep: () => void; onRevise: (i: number, v: string) => void; onHand: () => void
}) {
  const [skipTitle, setSkipTitle] = useState(true)
  const [open, setOpen] = useState<number | null>(null), [draft, setDraft] = useState('')
  const [said, setSaid] = useState('')
  const drag = useRef<{ y: number; done: boolean } | null>(null)
  const f = fold(now[0], now[1], { ignoreTitle: skipTitle ? pair.book.name : undefined })
  const hints = useMemo(() => { const q = fold(pair.a.text, pair.b.text); return q ? [q.onlyA, q.onlyB] : [[], []] }, [pair])
  if (!f) return null
  const none = !f.onlyA.length && !f.onlyB.length
  const touched = revised.some((r, i) => r !== null && r !== first[i])
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); setSaid(done) } catch { setSaid('복사 권한이 없어 복사하지 못했습니다. 문장을 길게 눌러 복사해 주세요.') } }
  const jump = (id: string) => { const el = document.getElementById(id); el?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  const fix = (i: number) => { setDraft(now[i]); setOpen(i); jump('result') }
  /** 결과를 보고 지금 할 일 하나 */
  const todo = !folded ? null
    : none ? { say: '두 사람에게 똑같이 말했습니다. 둘째 문장부터 바꿔 보세요.', act: '둘째 문장 고치기', run: () => fix(1) }
    : !touched && f.same.length > Math.min(f.onlyA.length, f.onlyB.length) ? { say: '겹친 말이 더 많습니다. 한 문장만 고쳐서 차이를 키워 보세요.', act: f.onlyA.length <= f.onlyB.length ? '첫 문장 고치기' : '둘째 문장 고치기', run: () => fix(f.onlyA.length <= f.onlyB.length ? 0 : 1) }
    : !verdict && !kept ? { say: '두 문장이 갈라졌습니다. 듣는 사람도 그렇게 느끼는지 확인해 보세요.', act: '옆 사람에게 확인받기', run: onHand }
    : !kept ? { say: '확인까지 마쳤습니다. 내일 모임에서 볼 수 있게 한 장으로 남기세요.', act: '연습지 만들러 가기', run: () => jump('keep') } : null
  const line = (i: number) => (
    <div className={css.spoken}>
      <Seat i={i} />
      <div>
        <p className={css.sentence} data-sentence={i}><Words parts={i ? f.b : f.a} folded={folded} /></p>
        {open === i ? (
          <form className={css.fix} onSubmit={e => { e.preventDefault(); if (draft.trim()) { onRevise(i, draft.trim()); setOpen(null) } }}>
            <label htmlFor={`fix${i}`} className="note">{hints[i].length ? <>이 질문에만 있는 말: {hints[i].join(', ')}</> : '이 독자에게만 맞는 말로 바꿔 보세요'}</label>
            <textarea id={`fix${i}`} autoFocus rows={2} maxLength={MAX} value={draft} onChange={e => setDraft(e.target.value)} />
            <div className="row"><button className="btn" disabled={!draft.trim()}>고친 문장 쓰기</button><button type="button" className="text" onClick={() => setOpen(null)}>그대로 두기</button></div>
          </form>
        ) : <button className="text" onClick={() => { setDraft(now[i]); setOpen(i) }} data-fix={i}>이 문장 고치기</button>}
      </div>
    </div>
  )
  return (
    <>
      <section className={css.block} aria-labelledby="result" data-result>
        <h2 id="result" ref={headRef} tabIndex={-1}>누구에게 한 말이 남았나요</h2>
        {sample && <p className={css.sample}>연습 예문입니다. 직접 쓴 문장으로 바꿔 보세요.</p>}
        <div className={css.foldbox} data-folded={folded}>
          {line(0)}
          <button className={css.strip} aria-pressed={folded}
            onPointerDown={e => { drag.current = { y: e.clientY, done: false }; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerMove={e => { const d = drag.current; if (d && !d.done && Math.abs(e.clientY - d.y) > 18) { d.done = true; setFolded(!folded) } }}
            onPointerCancel={() => { drag.current = null }}
            onClick={() => { const d = drag.current; drag.current = null; if (!d?.done) setFolded(!folded) }}>
            <span>{folded ? '원문 펼치기' : '같은 말 접기'}</span>
          </button>
          {line(1)}
        </div>
        <div role="status" className={css.count}>
          {folded && (none
            ? <p><b>접고 나니 남는 말이 없습니다.</b> 두 질문에서 다른 부분을 한 문장에만 넣어 보세요. 가: {hints[0].join(', ') || '없음'} / 나: {hints[1].join(', ') || '없음'}</p>
            : <p>겹친 말 {f.same.length}개{f.same.length > 0 && `(${f.same.join(', ')})`}, 첫 문장에만 {f.onlyA.length}개, 둘째 문장에만 {f.onlyB.length}개<span className="hidden">. 첫 문장에만 있는 말: {f.onlyA.join(', ')}. 둘째 문장에만 있는 말: {f.onlyB.join(', ')}</span></p>)}
        </div>
        {todo && <div className={css.todo} data-todo><p><b>지금 할 일</b> {todo.say}</p><div className="row"><button className="btn" onClick={todo.run}>{todo.act}</button>{!none && !kept && <button className="text" onClick={() => jump('keep')}>혼자 연습 중이면 바로 연습지로</button>}</div></div>}
        <label className={css.toggle}><input type="checkbox" checked={skipTitle} onChange={e => setSkipTitle(e.target.checked)} /> 책 제목은 비교에서 빼기</label>
        <p className="note">띄어쓰기로 나눈 단순 비교라 조사만 달라도 다른 말로 셉니다. 겹치는 말이 있다고 나쁜 소개는 아니고, 설득력을 잰 값도 아닙니다.</p>
        {touched && (
          <div className={css.diff} data-diff>
            <h3>고치기 전과 후</h3>
            {[0, 1].map(i => revised[i] !== null && revised[i] !== first[i] && <dl key={i}><Seat i={i} /><div><dt>전</dt><dd>{first[i]}</dd></div><div><dt>후</dt><dd><b>{revised[i]}</b></dd></div></dl>)}
            <button className="btn line" onClick={() => copy([0, 1].map(i => `${'가나'[i]}. ${[pair.a, pair.b][i].text}\n전: ${first[i]}\n후: ${now[i]}`).join('\n\n'), '전후 문장을 복사했습니다.')}>전후 문장 복사</button>
          </div>
        )}
        {(pair.neighborA || pair.neighborB) && folded && (
          <div className={css.swap}>
            <h3>청중을 바꾸면 비교 대상도 바뀝니다</h3>
            <div className={css.pair}>{[pair.neighborA, pair.neighborB].map((n, i) => <p key={i}><Seat i={i} /> <span>{n ? <>{edition.synthetic ? n.book.name : <a href={genrank.book(n.book.slug)}>{n.book.name}</a>} <b className={css.num}>{n.hits}/{n.n}</b></> : '이쪽에만 나온 책 없음'}</span></p>)}</div>
          </div>
        )}
      </section>

      <section className={css.block} aria-labelledby="ask">
        <h2 id="ask">다른 사람에게도 다르게 들리나요</h2>
        <p className={css.intro}>옆 사람에게 화면을 건네면 질문을 가리고 두 문장의 순서를 섞습니다. 혼자라면 건너뛰고 연습지를 만들면 됩니다.</p>
        {verdict && <p className={css.verdict} role="status" data-verdict={verdict.kind}>{verdict.kind === 'match' ? '듣는 사람이 의도한 대로 연결했습니다.' : verdict.kind === 'miss' ? '듣는 사람은 반대로 연결했습니다.' : '듣는 사람은 구분되지 않는다고 했습니다.'} {verdict.clue ? `판단에 쓴 말은 “${verdict.clue}”입니다.` : ''} 한 사람의 답입니다.</p>}
        <button className="btn" onClick={onHand}>{verdict ? '다시 건네기' : '상대에게 건네기'}</button>
      </section>

      <Keep pair={pair} edition={edition} first={first} revised={revised} sample={sample} site={site} clue={verdict?.clue ?? null} say={setSaid} copy={copy} onKeep={onKeep} />
      <p className={css.said} role="status">{said}</p>
      {kept && (
        <section className={css.block} aria-labelledby="after" data-after>
          <h2 id="after">이어서 하기</h2>
          <div className="row">
            {next && <Link className="btn" href={next.path}>다음 책 『{next.book}』 연습하기</Link>}
            <Link className="btn line" href={`/rounds?with=${pair.id}`}>이 문제로 모임 진행표 만들기</Link>
            <Link className="btn line" href={bookPath(pair.book.slug)}>같은 책, 다른 독자 찾기</Link>
          </div>
        </section>
      )}
    </>
  )
}

function Keep({ pair, edition, first, revised, sample, site, clue, say, copy, onKeep }: { pair: Pair; edition: Edition; first: Two<string>; revised: Two<string | null>; sample: boolean; site: string; clue: string | null; say: (s: string) => void; copy: (t: string, d: string) => void; onKeep: () => void }) {
  const [made, setMade] = useState<{ url: string; blob: Blob; of: string } | null>(null), [busy, setBusy] = useState(false)
  const of = JSON.stringify([first, revised, clue, sample])
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url) }, [made])
  const make = async () => {
    setBusy(true)
    try {
      const blob = await drawSheet({ book: pair.book.name, questions: [pair.a.text, pair.b.text], first, revised, clue, sample, edition: edition.edition, from: edition.from, to: edition.to, synthetic: edition.synthetic })
      setMade({ url: URL.createObjectURL(blob), blob, of }); say(''); onKeep()
    } catch { say('이 브라우저에서는 이미지를 만들지 못했습니다. 전후 문장 복사를 이용해 주세요.') }
    setBusy(false)
  }
  const link = `${site}${playPath(edition.edition, pair.id)}`
  const share = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: `『${pair.book.name}』, 누구에게 한 말일까요?`, url: link }) } catch { /* 공유창을 닫음 */ } return }
    copy(link, '같은 문제 링크를 복사했습니다. 쓴 문장은 들어 있지 않습니다.')
  }
  const copyImage = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': made!.blob })]); say('연습지를 복사했습니다.') } catch { say('이 브라우저는 이미지 복사를 막고 있습니다. PNG로 저장해 주세요.') }
  }
  const save = () => {
    const ok = store([{ id: `${Date.now()}`, edition: edition.edition, pairId: pair.id, book: pair.book.name, questions: [pair.a.text, pair.b.text], first, revised, savedAt: new Date().toISOString() }, ...parse(snapshot())])
    if (ok) onKeep()
    say(ok ? '이 브라우저에 저장했습니다. 첫 화면에서 다시 볼 수 있습니다.' : '이 브라우저는 저장을 막고 있습니다. 연습지 PNG로 남겨 주세요.')
  }
  return (
    <section className={css.block} aria-labelledby="keep">
      <h2 id="keep">연습지로 남기기</h2>
      <div className="row">
        <button className="btn" onClick={make} disabled={busy}>{busy ? '그리는 중' : made && made.of !== of ? '바뀐 문장으로 다시 만들기' : '연습지 미리보기'}</button>
        <button className="btn line" onClick={save}>이 브라우저에 저장</button>
        <button className="btn line" onClick={share}>같은 문제 공유하기</button>
      </div>
      {made && made.of === of && (
        <figure className={css.preview}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 blob */}
          <img src={made.url} width={1080} height={1350} alt={`말바꿈 연습지. ${pair.book.name}. 가: ${revised[0] ?? first[0]} 나: ${revised[1] ?? first[1]}`} />
          <figcaption><p>쓴 문장이 그림에 들어 있습니다. 확인한 뒤 저장하세요.</p><div className="row"><a className="btn" href={made.url} download={`malbakkum-${edition.edition}-${pair.id}.png`}>PNG 저장</a><button className="btn line" onClick={copyImage}>그림 복사</button></div></figcaption>
        </figure>
      )}
    </section>
  )
}
