'use client'
import QRCode from 'qrcode'
import { useMemo, useState } from 'react'
import type { Edition } from '@/core/edition.mjs'
import { pickRounds } from '@/core/select.mjs'
import { playPath } from '@/lib/site'
import { Source } from './bits'
import css from './Rounds.module.css'

function Qr({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const { modules: m } = QRCode.create(text, { errorCorrectionLevel: 'M' })
    let d = ''
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(x, y)) d += `M${x} ${y}h1v1h-1z`
    return { size: m.size, path: d }
  }, [text])
  return <svg className={css.qr} viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label={label} shapeRendering="crispEdges"><rect x="-4" y="-4" width={size + 8} height={size + 8} fill="#fff" /><path d={path} fill="#000" /></svg>
}

export default function Rounds({ edition, site }: { edition: Edition; site: string }) {
  const [rounds, setRounds] = useState(() => pickRounds(edition.pairs))
  return (
    <main id="main" className="wrap page">
      <div className={css.screen}>
        <h1>오늘 모임 3라운드</h1>
        <p className="lead">책과 질문이 서로 겹치지 않는 문제를 뽑아 A4 한 장으로 만듭니다.{rounds.length < 3 && ` 이번 판에서 겹치지 않는 문제는 ${rounds.length}개라 억지로 세 개를 채우지 않았습니다.`}</p>
        <div className="row" style={{ marginTop: 20 }}><button className="btn" onClick={() => window.print()}>인쇄하거나 PDF로 저장</button><button className="btn line" onClick={() => setRounds(pickRounds(edition.pairs, Math.random))}>오늘 3라운드 다시 뽑기</button></div>
        {site.includes('//localhost') && <p className="note" style={{ marginTop: 10 }}>배포 주소가 설정되지 않아 QR이 이 컴퓨터 주소를 가리킵니다. 나눠 주기 전에 NEXT_PUBLIC_SITE_URL을 설정하고 다시 빌드하세요.</p>}
      </div>
      <article className={css.sheet} aria-label="진행표">
        <header><h2>말바꿈 진행표</h2><p>한 사람당 20초씩 두 번. 듣는 사람은 어느 질문에 한 말인지 맞힙니다.</p></header>
        <ol>{rounds.map((p, i) => (
          <li key={p.id} data-round={p.id}>
            <div className={css.head}><h3><small>{i + 1}라운드</small> {p.book.name}</h3><Qr text={`${site}${playPath(edition.edition, p.id)}`} label={`${p.book.name} 문제로 가는 QR 코드`} /></div>
            <ul className={css.steps}><li><b>가 20초</b><span>{p.a.text}</span></li><li><b>나 20초</b><span>{p.b.text}</span></li></ul>
            <p className={css.blank}>들은 사람이 적는 결정적인 단어</p>
          </li>
        ))}</ol>
        <footer><Source edition={edition} /></footer>
      </article>
    </main>
  )
}
