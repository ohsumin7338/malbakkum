'use client'
import { chair, DIM, person } from '@/core/crowd.mjs'
import css from './Seats.module.css'

/** 객석. 한 자리가 AI의 소개 한 편이고, 누르면 그 답의 출처가 나온다. */
export default function Seats({ n, awake, picked, onPick, fresh = [] }: { n: number; awake: (i: number) => boolean; picked?: number | null; onPick?: (i: number) => void; fresh?: number[] }) {
  return (
    <div className={css.hall}>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}><defs dangerouslySetInnerHTML={{ __html: DIM }} /></svg>
      <ol className={css.seats} aria-label={`객석 ${n}자리`}>{Array.from({ length: n }, (_, i) => {
        const on = awake(i)
        return (
          <li key={i} data-seat={i} data-on={on ? '' : undefined} data-new={fresh.includes(i) ? '' : undefined} style={{ '--i': i % 7 } as React.CSSProperties}>
            <button onClick={() => onPick?.(i)} aria-pressed={picked === i} aria-label={`${i + 1}번 자리, ${on ? '깨어 있음' : '잠듦'}`}>
              <svg key={on ? 'w' : 'z'} viewBox="-14 -14 128 164" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<g${on ? '' : ' filter="url(#dim)"'}>${person(i, on)}<g transform="translate(0 20)">${chair(on)}</g></g>` }} />
            </button>
          </li>
        )
      })}</ol>
    </div>
  )
}
