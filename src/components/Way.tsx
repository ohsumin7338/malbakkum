'use client'
import Link from 'next/link'
import { flushSync } from 'react-dom'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { echoOf, firstOf } from '@/core/contexts.mjs'
import type { Edition } from '@/core/edition.mjs'
import { fold } from '@/core/text.mjs'
import { carried, kwon, labelOf, nameOf, wayBetween, type Atlas } from '@/core/way.mjs'
import { drawWay } from '@/lib/waysheet'
import { markToday, today } from '@/lib/days'
import { putOnShelf } from '@/lib/shelf'
import { tintOf } from '@/lib/tint'
import { genrank, WHAT, wayPath } from '@/lib/site'
import { Source } from './bits'
import Bring from './Bring'
import Fresh from './Fresh'
import Voice, { playAll, Wave, type Take } from './Voice'
import css from './Way.module.css'

/** 폴더블 기기의 접힌 정도(Device Posture API). 없는 브라우저가 많다. */
type Posture = EventTarget & { type: 'folded' | 'continuous' }
const MAX = 90
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

export default function Way({ edition: e, atlas, from, to, site, plays, next = null, heading = 'h1', when = '', checked = '', shelf = 0 }: {
  edition: Pick<Edition, 'edition' | 'from' | 'to' | 'synthetic' | 'rule'>; atlas: Atlas; from: string; to: string; site: string; plays: Record<string, string>; next?: { text: string; path: string } | null; heading?: 'h1' | 'h2'; when?: string; checked?: string; shelf?: number
}) {
  const [ends, setEnds] = useState<[string, string]>([from, to])
  /** 빌린 말로 시작한다. 낱말을 누르면 다음 사람에게 할 말로 이어지고, 고치면 내 말이 된다. */
  const lend = (slug: string) => firstOf(atlas.readers.find(r => r.slug === slug)!.context)
  const [said, setSaid] = useState<string[]>(() => [lend(from)]), [lent, setLent] = useState<boolean[]>([true]), [added, setAdded] = useState<string[]>([])
  const [folded, turn] = useState(false), [moving, setMoving] = useState(false), settle = useRef<ReturnType<typeof setTimeout>>(undefined), [card, setCard] = useState<string | null>(null), [note, setNote] = useState(''), [moved, setMoved] = useState(false)
  const [takes, setTakes] = useState<(Take | null)[]>([]), [hearing, setHearing] = useState(false), quiet = useRef<() => void>(() => {}), pinch = useRef(0)
  const boxes = useRef<(HTMLTextAreaElement | null)[]>([]), result = useRef<HTMLDivElement>(null), screen = useRef<HTMLOListElement>(null)
  /** 접고 펴는 동안에만 움직인다. 창 크기가 바뀔 때는 움직이지 않는다. */
  const setFolded = (v: boolean) => { if (v === folded) return; clearTimeout(settle.current); setMoving(true); settle.current = setTimeout(() => setMoving(false), 750); turn(v) }
  const way = useMemo(() => wayBetween(atlas, ends[0], ends[1]), [atlas, ends])
  const reader = (slug: string) => atlas.readers.find(r => r.slug === slug)!
  const A = reader(ends[0]), B = reader(ends[1]), n = way?.readers.length ?? 0
  const lines = Array.from({ length: n }, (_, i) => said[i] ?? '')
  const wrote = lines.map(s => /[\p{L}\p{N}]/u.test(s)), voices = Array.from({ length: n }, (_, i) => takes[i] ?? null), spoken = voices.reduce((t, v) => t + (v?.secs ?? 0), 0)
  const ready = n > 0 && wrote.every((w, i) => w || voices[i]), typed = ready && wrote.every(Boolean)
  const isSample = lines.some((s, i) => s && lent[i])
  const links = lines.map((s, i) => (i ? carried(lines[i - 1], s) : []))
  const broken = links.findIndex((l, i) => i > 0 && wrote[i] && wrote[i - 1] && !l.length)
  const met = folded && ready && wrote[0] && wrote[n - 1] ? fold(lines[0], lines[n - 1]) : null
  const clear = () => { setFolded(false); setCard(null); setNote('') }
  const start = (a: string) => { setSaid(s => (lent[0] || !s[0] ? [lend(a)] : s.slice(0, 1))); setLent(l => (lent[0] || !said[0] ? [true] : l.slice(0, 1))); setTakes([]); setMoved(true); clear() }
  const pick = (i: number, slug: string) => { const [a, b] = ends, to = i ? (slug === a ? [b, a] : [a, slug]) : slug === b ? [b, a] : [slug, b]; setEnds(to as [string, string]); start(to[0]) }
  const put = (i: number, v: string, borrowed: boolean, rest = false) => {
    // 빌린 말을 바꾸면 그 뒤에 빌린 말도 다시 고르게 비운다
    const keep = (k: number) => k < i || !rest || !lent[k]
    setSaid(Array.from({ length: n }, (_, k) => (k === i ? v : keep(k) ? lines[k] : ''))); setLent(Array.from({ length: n }, (_, k) => (k === i ? borrowed : keep(k) && !!lent[k]))); clear()
  }
  const write = (i: number, v: string) => put(i, v, false)
/** 누른 그 자리에서 커서를 놓는다. 늦추면 그사이 다른 칸을 누른 사람의 커서를 뺏고, 아이폰은 자판을 띄우지 않는다. */
  const caret = (i: number, change: () => void) => { flushSync(change); const b = boxes.current[i]; b?.focus({ preventScroll: true }); b?.setSelectionRange(b.value.length, b.value.length); b?.scrollIntoView({ block: 'nearest', behavior: calm() }) }
  const take = (i: number, word: string) => {
    if (lines[i].trim() && !lent[i]) { caret(i, () => write(i, `${lines[i].trim()} ${word} `.slice(0, MAX))); return }
    put(i, echoOf(way!.readers[i].context, word), true, true)
    setTimeout(() => screen.current?.querySelector(`[data-person="${i}"]`)?.scrollIntoView({ block: 'nearest', behavior: calm() }), 60)
  }
  const edit = (i: number) => caret(i, () => { setFolded(false); setLent(Array.from({ length: n }, (_, k) => k !== i && !!lent[k])) })
  const close = () => { setFolded(true); navigator.vibrate?.(14); markToday(`${ends[0]}|${ends[1]}`); setAdded(putOnShelf(way!.stones.map(s => s.book.id), today())); requestAnimationFrame(() => { result.current?.focus({ preventScroll: true }); screen.current?.scrollIntoView({ block: 'start', behavior: calm() }) }) }
  const hear = () => { if (hearing) { quiet.current(); return } setHearing(true); quiet.current = playAll([voices[0], voices[n - 1]].flatMap(v => (v ? [v.url] : [])), () => setHearing(false)) }
  /** 폴더블 폰을 접으면 병풍도 접히고, 펴면 펼쳐진다 */
  const bend = useEffectEvent((type: string) => { if (type === 'folded' && ready && !folded) close(); if (type === 'continuous' && folded) setFolded(false) })
  useEffect(() => { const p = (navigator as Navigator & { devicePosture?: Posture }).devicePosture; if (!p) return; const f = () => bend(p.type); p.addEventListener('change', f); return () => p.removeEventListener('change', f) }, [])
  /** 두 손가락으로 오므리거나 벌린다. 문장을 다 쓴 뒤에만 받는다. */
  const gap = (t: React.TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
  const squeeze = (t: React.TouchList) => { if (t.length !== 2 || !pinch.current || !ready) return; const k = gap(t) / pinch.current; if (k < .7 && !folded) { pinch.current = 0; close() } else if (k > 1.4 && folded) { pinch.current = 0; setFolded(false) } }
  const script = way ? way.readers.map((r, i) => `${labelOf(r)}에게\n${lines[i] || '(목소리로 연습한 말)'}${way.stones[i] ? `\n(책: ${way.stones[i].book.name})` : ''}`).join('\n\n') : ''
  const copy = async (t: string, ok: string) => { try { await navigator.clipboard.writeText(t); setNote(ok) } catch { setNote('복사 권한이 없어 복사하지 못했습니다. 글자를 길게 눌러 복사해 주세요.') } }
  const url = `${site}${wayPath(ends[0], ends[1])}`
  const share = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: headline, url }) } catch { /* 공유창을 닫음 */ } return }
    copy(url, '이 길의 주소를 복사했습니다. 쓴 문장은 들어 있지 않습니다.')
  }
  const make = async () => {
    try { setCard(URL.createObjectURL(await drawWay({ title: headline, readers: way!.readers.map(labelOf), contexts: way!.readers.map(r => r.context), books: way!.stones.map(s => s.book.name), lines, sample: isSample, edition: e.edition, synthetic: e.synthetic }))); setNote('') } catch { setNote('이 브라우저에서는 그림을 만들지 못했습니다. 대본 복사를 이용해 주세요.') }
  }
  const headline = way ? `${nameOf(A)}에서 ${nameOf(B)}까지, 책 ${kwon(way.stones.length)}이면 건너갑니다` : `${nameOf(A)}에서 ${nameOf(B)}까지는 건너갈 책이 없습니다`
  const H = heading, lone = [A, B].find(r => !atlas.links.some(l => l.a === r.slug || l.b === r.slug))
  /** 제목 속의 굵은 말이 곧 고르는 칸이다. 보이는 글자 위에 투명한 선택 상자를 겹친다. */
  const end = (i: number) => (
    <span className={css.end} style={{ '--c': tintOf(reader(ends[i]).context) } as React.CSSProperties}>
      <span aria-hidden="true">{nameOf(reader(ends[i]))}</span>
      <select value={ends[i]} onChange={x => pick(i, x.target.value)} data-end={i} aria-label={i ? '마지막에 닿을 사람' : '먼저 말 걸 사람'}>{[...atlas.readers].sort((x, y) => (nameOf(x) < nameOf(y) ? -1 : 1)).map(r => <option key={r.slug} value={r.slug}>{nameOf(r)}</option>)}</select>
    </span>
  )
  const out = (href: string, text: string) => (e.synthetic ? <>{text}</> : <a href={href}>{text}</a>)

  return (
    <section className={css.way} aria-labelledby="way" data-way={way ? way.stones.length : 0}>
      <p className={css.what}>{when && <b>{when}</b>} {WHAT}</p>
      <H id="way" className={css.title} aria-label={headline}>
        <span className={css.part}>{end(0)}에서</span> <span className={css.part}>{end(1)}까지{way ? ',' : '는'}</span> <span className={css.part}>{way ? `책 ${kwon(way.stones.length)}이면` : '건너갈 책이'}</span> <span className={css.part}>{way ? '건너갑니다' : '없습니다'}</span>
      </H>

      {way ? (
        <>
          <ol ref={screen} key={ends.join()} className={`${css.screen} ${n < 5 ? css.wide : ''}`} data-moved={moved ? '' : undefined} data-live={moving ? '' : undefined} data-folded={folded} data-count={n} onTouchStart={x => { pinch.current = x.touches.length === 2 ? gap(x.touches) : 0 }} onTouchMove={x => squeeze(x.touches)}>
            {way.readers.flatMap((r, i) => {
              const s = way.stones[i], inner = i > 0 && i < n - 1, before = i ? lines[i - 1] : ''
              const words = before ? [...new Set(before.match(/[\p{L}\p{N}]{2,}/gu) ?? [])].slice(0, 6) : []
              const panel = (
                <li key={r.slug} className={css.person} data-person={i} data-inner={inner ? '' : undefined} inert={folded && inner} style={{ '--c': tintOf(r.context) } as React.CSSProperties}>
                  <div>
                    <p className={css.label}>{labelOf(r)}</p>
                    <p className={css.query}>{out(genrank.question(r.slug), `“${r.text}”`)}{!e.synthetic && <> <a className={css.origin} href={genrank.question(r.slug)}>GenRank.com 질문 원본</a></>}</p>
                    {folded && !inner && !met ? <div className={css.heard}>{voices[i] ? <><Wave peaks={voices[i].peaks} /><p>{voices[i].secs}초 동안 말했습니다</p></> : <p className={css.met}>{lines[i]}</p>}</div> : met && !inner ? (
                      <p className={css.met}>{(i ? met.b : met.a).map((w, k) => <span key={k} data-shared={w.shared ? '' : undefined}>{w.text}</span>)}</p>
                    ) : (
                      <>
                        {lent[i] && lines[i] ? (
                          <p className={css.lent} data-lent>{lines[i].split(/([\p{L}\p{N}]{2,})/u).map((w, k) => (k % 2 && i < n - 1 ? <button key={k} onClick={() => take(i + 1, w)} aria-pressed={links[i + 1].some(x => x.startsWith(w.slice(0, 2)) && w.startsWith(x.slice(0, 2)))} aria-label={`${w}, 다음 사람에게 이어 주기`} data-take={w}>{w}</button> : <span key={k}>{w}</span>))}</p>
                        ) : (
                          <textarea ref={x => { boxes.current[i] = x }} rows={2} maxLength={MAX} value={lines[i]} onChange={x => write(i, x.target.value)} aria-label={`${labelOf(r)}에게 할 말`} placeholder={!i ? '이 사람이 고개를 들 첫마디' : lines[i - 1] ? '앞 문장의 낱말을 눌러 보세요' : ' '} />
                        )}
                        {words.length > 0 && !lent[i - 1] && !links[i].length && <div className={css.words} role="group" aria-label="앞 문장에서 이어받을 말">{words.map(w => <button key={w} onClick={() => take(i, w)} data-take={w}>{w}</button>)}</div>}
                        <div className={css.own}>{lent[i] && lines[i] && <button onClick={() => edit(i)} data-edit aria-label={`${labelOf(r)}에게 할 말을 내 말로 고치기`}>내 말로 고치기</button>}
                        <Voice who={labelOf(r)} take={voices[i]} onTake={t => { setTakes(Array.from({ length: n }, (_, k) => (k === i ? t : voices[k]))); clear() }} /></div>
                      </>
                    )}
                  </div>
                </li>
              )
              if (!s) return [panel]
              const got = links[i + 1]
              return [panel, (
                <li key={`${r.slug}+`} className={css.book} data-stone={i} data-inner="" inert={folded}>
                  <div>
                    <p className={css.name} data-long={s.book.name.length > 11 ? '' : undefined}>{out(genrank.book(s.book.slug), s.book.name)}</p>
                    <p className={css.count}><span>앞사람 답 {s.a.n}번 중 {s.a.hits}번</span> <span>뒷사람 답 {s.b.n}번 중 {s.b.hits}번</span>{!e.synthetic && <a href={genrank.book(s.book.slug)}>GenRank.com 책 원본</a>}</p>
                    {got.length > 0 && <p className={css.thread} data-carried>이어받은 말 <b>{got.slice(0, 2).join(', ')}</b></p>}
                  </div>
                </li>
              )]
            })}
          </ol>
          <div className={css.act}>
            {folded ? <button className="btn line" onClick={() => setFolded(false)}>다시 펼치기</button> : <button className="btn" disabled={!ready} onClick={close}>가운데를 접어 맞대 보기</button>}
            {!folded && <p className={css.tip}>{ready ? '두 손가락으로 오므려도 접힙니다. 폴더블 폰은 폰을 접으면 함께 접힙니다.' : '색지마다 한마디씩 이으면 접을 수 있습니다.'}</p>}
          </div>
          <div ref={result} tabIndex={-1} className={css.result} role="status">
            {folded && ready && (
              <div className={css.todo} data-todo>
                {spoken > 0 && <p>목소리로 {spoken}초를 말했습니다. {spoken > 60 ? '1분을 넘겼으니 한 문장을 줄여 보세요.' : `1분까지 ${60 - spoken}초 남았습니다.`}</p>}
                {met && <p>책 {kwon(way.stones.length)}을 건너는 동안 첫마디의 말 {met.onlyA.length + met.same.length}개 {met.same.length ? <>중 ‘{met.same.join('’, ‘')}’만 끝까지 남고 {met.onlyA.length}개가</> : '모두가'} 바뀌었습니다.</p>}
                {broken > 0
                  ? <><p><b>지금 할 일</b> {labelOf(way.readers[broken])}에게 할 말이 앞 문장과 끊겼습니다. 말 하나만 이어받아 보세요.</p><button className="btn" onClick={() => edit(broken)}>끊긴 문장 고치기</button></>
                  : !typed ? <p><b>지금 할 일</b> {voices[0] && voices[n - 1] ? '첫마디와 끝마디를 이어 들어 보세요. 같은 사람의 말인데 듣는 사람이 바뀐 것이 들리나요?' : '들은 말을 글로도 옮겨 적으면 한 장으로 남길 수 있습니다.'}</p>
                  : <><p><b>지금 할 일</b> 모든 문장이 이어졌습니다. {isSample ? '빌린 말을 내 말로 고치거나, 이대로 소리 내어 읽고 한 장으로 남기세요.' : '소리 내어 한 번 읽고, 내일 볼 한 장으로 남기세요.'}</p><button className="btn" onClick={make}>한 장으로 남기기</button></>}
                {shelf > 0 && <p data-added>{added.length ? `${way.stones.filter(s => added.includes(s.book.id)).map(s => `『${s.book.name}』`).join(', ')} ${added.length}권을 책장에 새로 꽂았습니다.` : '이 길의 책은 이미 책장에 있습니다.'} <Link href="/#shelf">내 책장 보기</Link>{next && <> 내일은 다른 두 사람이 옵니다.</>}</p>}
                {voices[0] && voices[n - 1] && <button className="btn line" onClick={hear} data-hear>{hearing ? '멈추기' : '첫마디와 끝마디 이어 듣기'}</button>}
              </div>
            )}
          </div>
          {card && (
            <figure className={css.card} data-card>
              {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 그림 */}
              <img src={card} width={1080} height={1350} alt={`${headline}. ${lines.join(' ')}`} />
              <figcaption>
                <p>쓴 문장이 그림에 들어 있습니다. 확인한 뒤 저장하세요.</p>
                <div className="row"><a className="btn" href={card} download={`malbakkum-way-${e.edition}.png`}>PNG 저장</a><button className="btn line" onClick={() => copy(script, '대본을 복사했습니다.')}>대본 복사</button></div>
                {next && <p><Link href={next.path}>다음 길: {next.text}</Link></p>}
              </figcaption>
            </figure>
          )}
          {folded && ready && <Bring title={headline} url={url} script={script} first={lines[0] || labelOf(A)} books={way.stones.map(s => s.book)} synthetic={e.synthetic} />}
          <p className={css.why} aria-live="polite">{way.stones.length > 1 ? `두 질문의 답에 모두 ${e.rule.minHits}번 이상 나온 책은 없습니다. 그래도 ${way.readers.slice(1, -1).map(labelOf).join(', ')}를 거치면 길이 생깁니다.` : `‘${way.stones[0].book.name}’\u2060이 두 질문의 답에 모두 나왔습니다. 이 책 한 권으로 바로 건너갑니다.`}</p>
          <div className={css.tools}>
            <Link className="btn line" href={`/relay#from=${encodeURIComponent(ends[0])}&to=${encodeURIComponent(ends[1])}`} data-relay-start>여럿이 접어서 넘기기</Link>
            <button className="btn line" onClick={() => pick(0, ends[1])}>방향 바꾸기</button>
            <button className="btn line" onClick={share}>이 길 공유하기</button>
            {way.stones.map((s, i) => { const p = plays[[way.readers[i].slug, way.readers[i + 1].slug].sort().join('|') + '|' + s.book.id]; return p && <Link key={s.book.id} className="btn line" href={p}>『{s.book.name}』 한 권만 자세히 연습</Link> })}
          </div>
        </>
      ) : (
        <div className={css.none} data-none>
          <p>이번 판에서는 두 사람 사이에 놓을 책을 찾지 못했습니다.</p>
          {lone?.top && <p>{labelOf(lone)}에게 가장 많이 나온 책은 {out(genrank.book(lone.top.book.slug), lone.top.book.name)}입니다. {lone.top.n}번 중 {lone.top.hits}번 나왔지만, {lone.top.elsewhere ? `나머지 질문 ${atlas.asked - 1}개 중 ${lone.top.elsewhere}개에서만 드물게 보였습니다.` : `나머지 질문 ${atlas.asked - 1}개에는 한 번도 나오지 않았습니다.`}</p>}
          <button className="btn" onClick={() => { setEnds([from, to]); start(from) }}>이어지는 두 사람 보기</button>
        </div>
      )}
      <p className={css.said} role="status">{note}</p>
      <div className={css.src}><Source edition={e} /><Fresh edition={e.edition} checked={checked} /></div>
    </section>
  )
}
