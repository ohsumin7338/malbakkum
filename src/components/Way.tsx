'use client'
import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import type { Edition } from '@/core/edition.mjs'
import { fold } from '@/core/text.mjs'
import { carried, kwon, labelOf, nameOf, wayBetween, type Atlas } from '@/core/way.mjs'
import { drawWay } from '@/lib/waysheet'
import { markToday } from '@/lib/days'
import { tintOf } from '@/lib/tint'
import { genrank, WHAT, wayPath } from '@/lib/site'
import { Source } from './bits'
import Fresh from './Fresh'
import css from './Way.module.css'

const MAX = 90
/** 직접 쓴 연습 예문. 책 내용이나 AI의 답변이 아니다. */
const sample = (names: string[]) => names.map((n, i) => (i === 0 ? `${n}만 찾는 분이라면, 오늘은 첫 장면부터 같이 펴 볼까요?` : i === 1 ? `장면 하나에 멈춘 적 있다면, ${n} 코너로 이어서 가 보겠습니다.` : `이어서 건넬 책은, ${n} 코너에 처음 온 분도 내일 아침 펼 수 있습니다.`))
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

export default function Way({ edition: e, atlas, from, to, site, plays, next = null, heading = 'h1' }: {
  edition: Pick<Edition, 'edition' | 'from' | 'to' | 'synthetic' | 'rule'>; atlas: Atlas; from: string; to: string; site: string; plays: Record<string, string>; next?: { text: string; path: string } | null; heading?: 'h1' | 'h2'
}) {
  const [ends, setEnds] = useState<[string, string]>([from, to])
  const [said, setSaid] = useState<string[]>([])
  const [folded, setFolded] = useState(false), [isSample, setIsSample] = useState(false), [card, setCard] = useState<string | null>(null), [note, setNote] = useState(''), [moved, setMoved] = useState(false)
  const boxes = useRef<(HTMLTextAreaElement | null)[]>([]), result = useRef<HTMLDivElement>(null), screen = useRef<HTMLOListElement>(null)
  const way = useMemo(() => wayBetween(atlas, ends[0], ends[1]), [atlas, ends])
  const reader = (slug: string) => atlas.readers.find(r => r.slug === slug)!
  const A = reader(ends[0]), B = reader(ends[1]), n = way?.readers.length ?? 0
  const lines = Array.from({ length: n }, (_, i) => said[i] ?? '')
  const ready = n > 0 && lines.every(s => /[\p{L}\p{N}]/u.test(s))
  const links = lines.map((s, i) => (i ? carried(lines[i - 1], s) : []))
  const broken = links.findIndex((l, i) => i > 0 && !l.length)
  const met = folded && ready ? fold(lines[0], lines[n - 1]) : null
  const clear = () => { setFolded(false); setCard(null); setNote('') }
  const pick = (i: number, slug: string) => { setEnds(([a, b]) => (i ? (slug === a ? [b, a] : [a, slug]) : slug === b ? [b, a] : [slug, b])); setSaid(s => (isSample ? [] : s.slice(0, 1))); setIsSample(false); setMoved(true); clear() }
  const write = (i: number, v: string) => { setSaid(Array.from({ length: n }, (_, k) => (k === i ? v : lines[k]))); setIsSample(false); clear() }
  const take = (i: number, word: string) => { write(i, `${lines[i].trim()}${lines[i].trim() ? ' ' : ''}${word} `.slice(0, MAX)); const b = boxes.current[i]; requestAnimationFrame(() => { b?.focus(); b?.setSelectionRange(b.value.length, b.value.length) }) }
  const focusOn = (i: number) => { setFolded(false); setTimeout(() => { boxes.current[i]?.focus({ preventScroll: true }); boxes.current[i]?.scrollIntoView({ block: 'center', behavior: calm() }) }, 60) }
  const close = () => { setFolded(true); markToday(`${ends[0]}|${ends[1]}`); requestAnimationFrame(() => { result.current?.focus({ preventScroll: true }); screen.current?.scrollIntoView({ block: 'start', behavior: calm() }) }) }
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
      <p className={css.what}>{WHAT}</p>
      <H id="way" className={css.title} aria-label={headline}>
        <span className={css.part}>{end(0)}에서</span> <span className={css.part}>{end(1)}까지{way ? ',' : '는'}</span> <span className={css.part}>{way ? `책 ${kwon(way.stones.length)}이면` : '건너갈 책이'}</span> <span className={css.part}>{way ? '건너갑니다' : '없습니다'}</span>
      </H>
      <div className={css.guide}>

        <p className={css.why} aria-live="polite">{!way ? '이번 판에서는 두 사람 사이에 놓을 책을 찾지 못했습니다. 굵은 말을 눌러 다른 사람을 골라 보세요.' : way.stones.length > 1 ? `두 질문의 답에 모두 ${e.rule.minHits}번 이상 나온 책은 없습니다. 그래도 ${way.readers.slice(1, -1).map(labelOf).join(', ')}를 거치면 길이 생깁니다.` : `‘${way.stones[0].book.name}’\u2060이 두 질문의 답에 모두 나왔습니다. 이 책 한 권으로 바로 건너갑니다.`}</p>
        {way && <p className={css.how}><b>앞 문장의 말 하나를 이어받아</b> 다음 사람에게 할 첫마디로 바꿔 보세요.</p>}
        <button className="text" onClick={() => pick(0, ends[1])}>방향 바꾸기</button>
      </div>

      {way ? (
        <>
          <ol ref={screen} key={ends.join()} className={css.screen} data-moved={moved ? '' : undefined} data-live={ready ? '' : undefined} data-folded={folded} data-count={n}>
            {way.readers.flatMap((r, i) => {
              const s = way.stones[i], inner = i > 0 && i < n - 1, before = i ? lines[i - 1] : ''
              const words = before ? [...new Set(before.match(/[\p{L}\p{N}]{2,}/gu) ?? [])].slice(0, 6) : []
              const panel = (
                <li key={r.slug} className={css.person} data-person={i} data-inner={inner ? '' : undefined} inert={folded && inner} style={{ '--c': tintOf(r.context) } as React.CSSProperties}>
                  <div>
                    <p className={css.label}>{labelOf(r)}</p>
                    <p className={css.query}>{out(genrank.question(r.slug), `“${r.text}”`)}</p>
                    {met && !inner ? (
                      <p className={css.met}>{(i ? met.b : met.a).map((w, k) => <span key={k} data-shared={w.shared ? '' : undefined}>{w.text}</span>)}</p>
                    ) : (
                      <>
                        <textarea ref={x => { boxes.current[i] = x }} rows={2} maxLength={MAX} value={lines[i]} onChange={x => write(i, x.target.value)} aria-label={`${labelOf(r)}에게 할 말`} placeholder={i ? '이어받은 말로 시작해 보세요' : '이 사람이 고개를 들 첫마디'} />
                        {words.length > 0 && !links[i].length && <div className={css.words} role="group" aria-label="앞 문장에서 이어받을 말">{words.map(w => <button key={w} onClick={() => take(i, w)} data-take>{w}</button>)}</div>}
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
                    <p className={css.count}><span>앞사람 답 {s.a.n}번 중 {s.a.hits}번</span> <span>뒷사람 답 {s.b.n}번 중 {s.b.hits}번</span></p>
                    {got.length > 0 && <p className={css.thread} data-carried>이어받은 말 <b>{got.slice(0, 2).join(', ')}</b></p>}
                  </div>
                </li>
              )]
            })}
          </ol>
          {isSample && <p className={css.sample}>연습 예문입니다. 칸을 눌러 내 말로 바꿔 보세요.</p>}
          <div className={css.act}>
            {folded ? <button className="btn line" onClick={() => setFolded(false)}>다시 펼치기</button> : <button className="btn" disabled={!ready} onClick={close}>가운데를 접어 첫마디와 끝마디 맞대기</button>}
            {!ready && <button className="text" onClick={() => { setSaid(sample(way.readers.map(nameOf))); setIsSample(true); clear() }}>예문으로 먼저 해 보기</button>}
          </div>
          <div ref={result} tabIndex={-1} className={css.result} role="status">
            {met && (
              <div className={css.todo} data-todo>
                <p>책 {kwon(way.stones.length)}을 건너는 동안 첫마디의 말 {met.onlyA.length + met.same.length}개 {met.same.length ? <>중 ‘{met.same.join('’, ‘')}’만 끝까지 남고 {met.onlyA.length}개가</> : '모두가'} 바뀌었습니다.</p>
                {broken > 0
                  ? <><p><b>지금 할 일</b> {labelOf(way.readers[broken])}에게 할 말이 앞 문장과 끊겼습니다. 말 하나만 이어받아 보세요.</p><button className="btn" onClick={() => focusOn(broken)}>끊긴 문장 고치기</button></>
                  : <><p><b>지금 할 일</b> 모든 문장이 이어졌습니다. 소리 내어 한 번 읽고, 내일 볼 한 장으로 남기세요.</p><button className="btn" onClick={make}>한 장으로 남기기</button></>}
              </div>
            )}
          </div>
          {card && (
            <figure className={css.card} data-card>
              {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 그림 */}
              <img src={card} width={1080} height={1350} alt={`${headline}. ${lines.join(' ')}`} />
              <figcaption>
                <p>쓴 문장이 그림에 들어 있습니다. 확인한 뒤 저장하세요.</p>
                <div className="row"><a className="btn" href={card} download={`malbakkum-way-${e.edition}.png`}>PNG 저장</a><button className="btn line" onClick={() => copy(way.readers.map((r, i) => `${labelOf(r)}에게\n${lines[i]}${way.stones[i] ? `\n(책: ${way.stones[i].book.name})` : ''}`).join('\n\n'), '대본을 복사했습니다.')}>대본 복사</button></div>
                {next && <p><Link href={next.path}>다음 길: {next.text}</Link></p>}
              </figcaption>
            </figure>
          )}
          <div className={css.tools}>
            <button className="btn line" onClick={share}>이 길 공유하기</button>
            {way.stones.map((s, i) => { const p = plays[[way.readers[i].slug, way.readers[i + 1].slug].sort().join('|') + '|' + s.book.id]; return p && <Link key={s.book.id} className="btn line" href={p}>『{s.book.name}』 한 권만 자세히 연습</Link> })}
          </div>
        </>
      ) : (
        <div className={css.none} data-none>
          {lone?.top && <p>{labelOf(lone)}에게 가장 많이 나온 책은 {out(genrank.book(lone.top.book.slug), lone.top.book.name)}입니다. {lone.top.n}번 중 {lone.top.hits}번 나왔지만, {lone.top.elsewhere ? `나머지 질문 ${atlas.asked - 1}개 중 ${lone.top.elsewhere}개에서만 드물게 보였습니다.` : `나머지 질문 ${atlas.asked - 1}개에는 한 번도 나오지 않았습니다.`}</p>}
          <button className="btn" onClick={() => { setEnds([from, to]); clear() }}>이어지는 두 사람 보기</button>
        </div>
      )}
      <p className={css.said} role="status">{note}</p>
      <div className={css.src}><Source edition={e} /><Fresh edition={e.edition} /></div>
    </section>
  )
}
