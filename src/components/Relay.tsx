'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { Edition } from '@/core/edition.mjs'
import { contextByKey } from '@/core/contexts.mjs'
import { josa } from '@/core/finding.mjs'
import { keeps, LINE, pack, passable, unpack, write, type Paper } from '@/core/relay.mjs'
import { labelOf, nameOf, wayBetween, type Atlas, type Reader } from '@/core/way.mjs'
import { tintOf } from '@/lib/tint'
import { drawWay } from '@/lib/waysheet'
import { genrank, wayPath } from '@/lib/site'
import { Source } from './bits'
import css from './Relay.module.css'

const onHash = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
/** 접어서 넘기기. 앞사람의 문장은 접혀 보이지 않고, 넘겨받은 말 하나만 보인다. */
export default function Relay({ edition: e, atlas, start, site }: { edition: Pick<Edition, 'edition' | 'from' | 'to' | 'synthetic'>; atlas: Atlas; start: [string, string]; site: string }) {
  const hash = useSyncExternalStore(onHash, () => location.hash.slice(1), () => '')
  const sent = useMemo(() => unpack(hash), [hash])
  const fresh = useMemo<Paper>(() => {
    const q = new URLSearchParams(hash), way = wayBetween(atlas, q.get('from') ?? '', q.get('to') ?? '') ?? wayBetween(atlas, start[0], start[1])!
    return { r: way.readers.map(r => r.slug), b: way.stones.map(s => s.book.name), l: [], w: '' }
  }, [hash, atlas, start])
  const [mine, setMine] = useState<{ of: string; paper: Paper } | null>(null)
  const paper = mine?.of === hash ? mine.paper : sent ?? fresh
  const [draft, setDraft] = useState(''), [word, setWord] = useState(''), [cover, setCover] = useState(false), [open, setOpen] = useState(false), [note, setNote] = useState(''), [card, setCard] = useState<string | null>(null), [passed, setPassed] = useState<string | null>(null)
  const head = useRef<HTMLHeadingElement>(null), area = useRef<HTMLTextAreaElement>(null), moved = useRef(false)
  useEffect(() => { if (moved.current) head.current?.focus() }, [paper, cover, open])

  const readers = paper.r.map(s => atlas.readers.find(r => r.slug === s)), n = paper.r.length, k = paper.l.length, done = k === n, last = k === n - 1
  const broken = !!hash && !sent && !hash.includes('from='), gone = readers.some(r => !r)
  const words = passable(draft), held = keeps(paper, draft), pick = words.includes(word) ? word : '', ready = held && words.length > 0 && (last || !!pick)
  const reset = (p: Paper | null) => { moved.current = true; setMine(p ? { of: hash, paper: p } : null); setDraft(''); setWord(''); setNote(''); setPassed(null) }
  const blank = () => { history.replaceState(null, '', location.pathname); moved.current = true; setOpen(false); setCard(null); setMine({ of: '', paper: { ...fresh, l: [], w: '' } }); window.dispatchEvent(new HashChangeEvent('hashchange')); setDraft(''); setWord(''); setNote(''); setPassed(null) }
  const send = async (p: Paper, title: string, text: string) => {
    const url = `${site}/relay#${pack(p)}`
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, text, url }); return true } catch { return false } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); return true } catch { setNote('복사 권한이 없어 주소를 복사하지 못했습니다.'); return false }
  }
  const pass = async () => {
    const p = write(paper, draft, pick), to = contextByKey(readers[k + 1]!.context).label
    if (await send(p, '접힌 종이가 도착했습니다', `이어받을 말은 ‘${pick}’입니다. 앞말은 접혀 있어요. ${to}에게 할 말을 한 문장만 이어 써 주세요.`)) { moved.current = true; setPassed(pick) }
  }
  const finish = () => { reset(write(paper, draft, '')); setCard(null) }
  const make = async () => { const rs = readers as Reader[]; try { setCard(URL.createObjectURL(await drawWay({ title: `${nameOf(rs[0])}에서 ${nameOf(rs[n - 1])}까지, ${n}명이 접어 넘긴 말`, readers: rs.map(labelOf), contexts: rs.map(r => r.context), books: paper.b, lines: paper.l, sample: false, edition: e.edition, synthetic: e.synthetic }))) } catch { setNote('이 브라우저에서는 그림을 만들지 못했습니다.') } }
  const h = (t: string) => <h1 ref={head} tabIndex={-1} className={css.title}>{t}</h1>
  const tint = (r: Reader) => ({ '--c': tintOf(r.context) }) as React.CSSProperties

  if (broken || gone) return (
    <section className={css.relay} data-relay="broken">
      {h(broken ? '이 종이는 펼칠 수 없습니다' : '이 종이가 놓였던 길이 바뀌었습니다')}
      <p>{broken ? '주소가 중간에 잘린 것 같습니다. 보낸 사람에게 주소를 다시 받아 주세요.' : '새 측정 판이 나와 독자 구성이 달라졌습니다. 새 종이로 시작해 주세요.'}</p>
      <button className="btn" onClick={blank}>새 종이로 시작하기</button>
    </section>
  )
  const rs = readers as Reader[]
  if (cover) return (
    <section className={css.cover} style={tint(rs[k])} data-relay="cover">
      {h('다음 사람에게 폰을 건네세요')}
      <p>앞말은 접혀 있습니다. 받은 분만 아래를 눌러 주세요.</p>
      <button className="btn" onClick={() => { moved.current = true; setCover(false) }}>받았어요</button>
    </section>
  )
  if (passed) return (
    <section className={css.relay} data-relay="sent">
      {h(`‘${passed}’ 하나만 보이게 접어 보냈습니다`)}
      <p>받은 사람이 이어 쓰고 다시 넘깁니다. 마지막 사람이 펼쳐서 완성본을 보내 주면 모두가 볼 수 있습니다. 주소는 복사하거나 공유한 곳에만 있습니다.</p>
      <div className="row"><button className="btn line" onClick={() => setPassed(null)}>다시 보내기</button><button className="text" onClick={blank}>새 종이로 시작하기</button></div>
    </section>
  )
  if (done && !open) return (
    <section className={css.relay} data-relay="done">
      {h('종이가 끝까지 왔습니다')}
      <p>{n}명이 서로의 문장을 못 본 채 이어 썼습니다. 이제 펼쳐 보세요.</p>
      <ol className={css.stack} aria-hidden="true">{rs.map(r => <li key={r.slug} style={tint(r)} />)}</ol>
      <button className="btn" onClick={() => { moved.current = true; setOpen(true) }}>펼쳐 보기</button>
    </section>
  )
  if (done) return (
    <section className={css.relay} data-relay="open">
      {h(`${nameOf(rs[0])}에서 ${nameOf(rs[n - 1])}까지, 이렇게 건너왔습니다`)}
      <ol className={css.paper}>{rs.map((r, i) => (
        <li key={r.slug} style={{ ...tint(r), animationDelay: `${i * .28}s` }}><p className={css.who}>{labelOf(r)}에게</p><p className={css.said}>{paper.l[i]}</p>{paper.b[i] && <p className={css.book}>{paper.b[i]}</p>}</li>
      ))}</ol>
      <div className="row">
        <button className="btn" onClick={async () => { if (await send(paper, '펼친 종이가 도착했습니다', `${n}명이 한 문장씩 이어 쓴 종이입니다. 펼쳐 보세요.`)) setNote('완성본 주소를 준비했습니다. 함께 쓴 사람들에게 보내 주세요.') }}>완성본 보내기</button>
        <button className="btn line" onClick={make}>그림으로 남기기</button><button className="text" onClick={blank}>새 종이로 시작하기</button>
      </div>
      {card && <figure className={css.card}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 그림 */}
        <img src={card} width={1080} height={1350} alt={`완성한 종이. ${paper.l.join(' ')}`} /><a className="btn line" href={card} download="malbakkum-relay.png">PNG 저장</a></figure>}
      <p role="status" className={css.note}>{note}</p>
      <p><Link href={wayPath(paper.r[0], paper.r[n - 1])}>이 길을 혼자 건너 보기</Link></p><Source edition={e} />
    </section>
  )
  const r = rs[k]
  return (
    <section className={css.relay} data-relay={k ? 'turn' : 'start'}>
      {h(k ? `‘${paper.w}’, 이 말 하나만 넘어왔습니다` : '접어서 넘기면, 다음 사람은 말 하나만 봅니다')}
      <p className={css.lead}>{k ? `앞사람의 문장은 접혀 있습니다. ‘${paper.w}’${josa(paper.w, '을')} 넣어, 아래 독자에게 할 말을 한 문장 써 주세요.` : `${n}명이 한 문장씩 씁니다. 쓰고 나면 말 하나만 남기고 접어 넘깁니다. 끝까지 가서 펼치면 ${nameOf(rs[0])}에서 ${nameOf(rs[n - 1])}까지 말이 어떻게 바뀌었는지 보입니다.`}</p>
      <div className={css.paper}>
        {rs.slice(0, k).map((x, i) => <div key={x.slug} className={css.folded} style={tint(x)}><span>{i + 1}번째 문장, 접혀 있음</span></div>)}
        {k > 0 && <p className={css.bridge}><span>사이에 놓인 책 {e.synthetic ? paper.b[k - 1] : <BookLink atlas={atlas} name={paper.b[k - 1]} />}</span><b>{paper.w}</b></p>}
        <div className={css.turn} style={tint(r)}>
          <p className={css.who}>{labelOf(r)}에게</p>
          <p className={css.query}>{e.synthetic ? `“${r.text}”` : <a href={genrank.question(r.slug)}>“{r.text}”</a>}라고 물은 사람입니다</p>
          <textarea ref={area} rows={2} maxLength={LINE} value={draft} onChange={x => setDraft(x.target.value)} aria-label={`${labelOf(r)}에게 할 말`} placeholder={k ? `${paper.w}…` : contextByKey(r.context).opener ?? '첫마디'} />
          {k > 0 && !held && <button className={css.chip} onClick={() => { setDraft(`${draft.trim()}${draft.trim() ? ' ' : ''}${paper.w} `.slice(0, LINE)); area.current?.focus() }} data-take>{paper.w} 넣기</button>}
          {!last && words.length > 0 && held && <div role="group" aria-label="다음 사람에게 넘길 말"><p className={css.ask}>다음 사람에게 넘길 말 하나를 고르세요</p><div className={css.chips}>{words.map(w => <button key={w} className={css.chip} aria-pressed={pick === w} onClick={() => setWord(w)} data-word={w}>{w}</button>)}</div></div>}
        </div>
        {rs.slice(k + 1).map(x => <div key={x.slug} className={css.wait} style={tint(x)}><span>{labelOf(x)}, 다음 차례</span></div>)}
      </div>
      <div className="row">
        {last ? <button className="btn" disabled={!ready} onClick={finish}>다 썼어요, 펼치러 가기</button> : <>
          <button className="btn" disabled={!ready} onClick={pass}>접어서 링크로 보내기</button>
          <button className="btn line" disabled={!ready} onClick={() => { reset(write(paper, draft, pick)); setCover(true) }}>접어서 옆 사람에게 폰 건네기</button></>}
      </div>
      <p role="status" className={css.note}>{note}</p>
      <p className="note">문장은 서버에 저장하지 않고 주소 안에 접혀 갑니다. 주소를 가진 사람은 끝까지 가면 모든 문장을 볼 수 있으니 개인 정보는 쓰지 마세요.</p>
      <Source edition={e} />
    </section>
  )
}
const BookLink = ({ atlas, name }: { atlas: Atlas; name: string }) => { const b = atlas.links.flatMap(l => l.books).find(s => s.book.name === name)?.book; return b ? <a href={genrank.book(b.slug)}>{name}</a> : <>{name}</> }
