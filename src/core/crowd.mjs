// @ts-check
// 객석 그림. 화면, 공유 그림, 내려받는 그림이 모두 이 함수 하나로 그린다.
// 한 사람은 가로 100, 세로 128 칸. 잠든 모습(z)과 깬 모습(w)을 따로 그린다.

export const INK = '#17151F', NIGHT = '#211E2E', SEAT = '#8E2430', SEAT_ON = '#D8443C', LAMP = '#FFD35C'
const SKIN = ['#F6CDA6', '#EDB48A', '#FBDCC0', '#D99A6C', '#F3C09B', '#C98357']
const HAIR = ['#17151F', '#3B2621', '#6B3B22', '#C9C3BC', '#17151F', '#93482A', '#EDE7DE', '#2B2A48']
const WEAR = ['#F2B632', '#2F8F83', '#F08A9B', '#EFE6D3', '#3E6FC4', '#E8663C', '#8FB85A', '#C9A6DC']

/** @typedef {{ skin: number, hair: number, cut: string, wear: number, on: string[], nap: string, face: string }} Person */
/** @type {Person[]} 자리마다 다른 사람. on: 소품, nap: 자는 버릇, face: 깬 표정 */
export const PEOPLE = [
  { skin: 0, hair: 0, cut: 'bob', wear: 0, on: ['glasses'], nap: 'left', face: 'smile' },
  { skin: 1, hair: 1, cut: 'crop', wear: 1, on: [], nap: 'back', face: 'oh' },
  { skin: 2, hair: 5, cut: 'bun', wear: 2, on: ['earring'], nap: 'right', face: 'lean' },
  { skin: 3, hair: 3, cut: 'bald', wear: 3, on: ['mustache', 'glasses'], nap: 'front', face: 'smile' },
  { skin: 0, hair: 4, cut: 'long', wear: 4, on: ['book'], nap: 'book', face: 'oh' },
  { skin: 4, hair: 2, cut: 'curly', wear: 5, on: [], nap: 'left', face: 'grin' },
  { skin: 2, hair: 0, cut: 'cap', wear: 6, on: [], nap: 'front', face: 'oh' },
  { skin: 1, hair: 6, cut: 'perm', wear: 7, on: ['glasses', 'pearls'], nap: 'back', face: 'smile' },
  { skin: 5, hair: 0, cut: 'fade', wear: 0, on: ['phones'], nap: 'right', face: 'grin' },
  { skin: 0, hair: 1, cut: 'tails', wear: 2, on: [], nap: 'left', face: 'oh' },
  { skin: 3, hair: 0, cut: 'part', wear: 4, on: ['tie'], nap: 'back', face: 'lean' },
  { skin: 0, hair: 0, cut: 'cat', wear: 3, on: [], nap: 'front', face: 'cat' },
  { skin: 4, hair: 7, cut: 'bob', wear: 5, on: ['scarf'], nap: 'right', face: 'smile' },
  { skin: 2, hair: 2, cut: 'beanie', wear: 1, on: [], nap: 'left', face: 'grin' },
  { skin: 1, hair: 0, cut: 'long', wear: 7, on: ['glasses'], nap: 'front', face: 'lean' },
  { skin: 0, hair: 4, cut: 'crop', wear: 6, on: ['mask'], nap: 'back', face: 'oh' },
  { skin: 3, hair: 6, cut: 'bald', wear: 0, on: ['beard'], nap: 'right', face: 'grin' },
  { skin: 2, hair: 5, cut: 'curly', wear: 4, on: ['earring'], nap: 'book', face: 'oh' },
  { skin: 5, hair: 0, cut: 'bun', wear: 5, on: [], nap: 'left', face: 'smile' },
  { skin: 0, hair: 3, cut: 'part', wear: 1, on: ['glasses'], nap: 'front', face: 'lean' },
  { skin: 4, hair: 1, cut: 'tails', wear: 0, on: ['scarf'], nap: 'back', face: 'grin' },
  { skin: 1, hair: 0, cut: 'cap', wear: 2, on: [], nap: 'right', face: 'smile' },
  { skin: 2, hair: 4, cut: 'fade', wear: 3, on: ['glasses'], nap: 'left', face: 'oh' },
  { skin: 0, hair: 2, cut: 'beanie', wear: 7, on: ['phones'], nap: 'back', face: 'smile' },
]

const S = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`
/** @param {string} d @param {string} fill @param {string} [more] */
const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${S} ${more}/>`
/** @param {string} d @param {number} [w] */
const line = (d, w = 2.6) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const HEAD = 'M27 45C26 27 37 17 51 17c15 0 24 11 23 28-1 17-10 29-24 29S28 62 27 45Z'

/** @param {Person} u 머리 뒤쪽 */
function back(u) {
  const h = HAIR[u.hair]
  if (u.cut === 'bob') return p('M20 58C15 28 29 9 51 9s36 18 31 49c-1 8-7 11-14 10H33c-7 1-12-2-13-10Z', h)
  if (u.cut === 'long') return p('M19 92C15 66 14 36 24 21 31 11 41 8 52 9c22 1 31 20 30 44 0 14 1 27-1 39-8 4-18 3-22-2H42c-6 5-16 6-23 2Z', h)
  if (u.cut === 'bun') return p('M40 13c-3-9 4-15 12-15s15 7 11 15Z', h) + p('M23 46C20 24 33 12 51 12s31 12 28 34Z', h)
  if (u.cut === 'tails') return p('M24 40C10 38 4 50 7 66c6 3 14-1 17-9Z', h) + p('M77 40c14-2 20 10 17 26-6 3-14-1-17-9Z', h) + p('M23 46C20 24 33 12 51 12s31 12 28 34Z', h)
  if (u.cut === 'curly') return p('M22 62c-9-1-12-12-6-18-6-7-1-17 7-18 0-9 10-15 18-11 6-8 19-7 23 1 9-3 17 5 15 14 8 3 10 13 4 18 5 7 1 15-7 15Z', h)
  if (u.cut === 'perm') return p('M20 52c-8-3-8-14-1-18-3-8 4-16 12-15 3-9 14-11 20-6 7-5 18-2 20 6 8 0 14 8 11 15 7 5 6 15-2 18Z', h)
  return ''
}
/** @param {Person} u 이마와 옆머리, 모자 */
function front(u) {
  const h = HAIR[u.hair]
  if (u.cut === 'bob') return p('M25 43c3-3 5-9 6-14 9 6 28 8 42 1 1 5 2 9 4 13C80 22 68 12 51 12S22 23 25 43Z', h)
  if (u.cut === 'long') return p('M26 46c1-10 12-17 22-26 6 11 18 17 28 24C77 24 67 12 51 12 34 12 24 26 26 46Z', h)
  if (u.cut === 'bun') return p('M26 40c9-1 18-7 23-15 6 9 16 14 27 14C75 22 66 13 51 13S28 22 26 40Z', h)
  if (u.cut === 'tails') return p('M26 40c12-2 20-8 24-18 4 10 14 16 26 17C75 22 66 13 51 13S27 22 26 40Z', h) + line('M50 14v9', 2)
  if (u.cut === 'curly') return p('M27 38c4-1 7-4 8-8 5 4 11 4 14 0 5 5 11 4 14 0 2 4 6 7 11 7C74 21 65 14 51 14S28 23 27 38Z', h)
  if (u.cut === 'perm') return p('M27 36c5 1 9-2 10-6 4 4 11 4 14 0 4 4 10 4 13 0 2 4 5 6 10 6-1-14-10-21-24-21S28 23 27 36Z', h)
  if (u.cut === 'crop') return p('M25 41c3-4 5-7 5-12 13 4 30 3 42-3 1 6 2 10 5 14C80 19 68 9 50 10 31 10 21 22 25 41Z', h)
  if (u.cut === 'fade') return p('M29 33c-2-12 6-22 22-22 15 0 25 9 22 21-6-4-13-6-22-6s-16 2-22 7Z', h)
  if (u.cut === 'part') return p('M25 42c4-3 6-8 6-14 9 1 19-3 25-9 4 8 11 13 19 15 1 3 1 5 2 8C81 20 69 10 51 10S21 22 25 42Z', h)
  if (u.cut === 'bald') return p('M26 47c-4-4-4-13 0-17 3 4 4 10 3 16Z', h) + p('M75 46c4-4 4-13 0-17-3 4-4 10-3 16Z', h) + line('M43 25c4-2 9-2 13 0', 2)
  if (u.cut === 'cap') return p('M26 36C24 18 35 8 51 8s28 10 26 28c-16-6-35-6-51 0Z', WEAR[(u.wear + 3) % 8]) + p('M24 37c14-8 42-9 58-1 6 3 8 6 6 8-19-6-44-7-63-1-4 1-5-3-1-6Z', WEAR[(u.wear + 3) % 8]) + `<circle cx="51" cy="8" r="3" fill="${INK}"/>`
  if (u.cut === 'beanie') return p('M25 36C21 14 35 5 51 5s31 10 27 31Z', WEAR[(u.wear + 4) % 8]) + p('M22 31c18-5 41-5 58 0 2 4 2 8 0 12-18-5-41-5-58 0-2-4-2-8 0-12Z', WEAR[(u.wear + 4) % 8]) + line('M34 31v8M43 29v9M52 29v9M61 30v9M70 31v9', 1.8) + `<circle cx="51" cy="3" r="5.5" fill="#EFE6D3" ${S}/>`
  return ''
}
const eyeW = (/** @type {number} */ x, /** @type {number} */ y, dx = 0) => `<ellipse cx="${x}" cy="${y}" rx="6.4" ry="7.4" fill="#FFF" ${S}/><circle cx="${x + dx}" cy="${y + .6}" r="3.3" fill="${INK}"/><circle cx="${x + dx + 1.2}" cy="${y - 1}" r="1.1" fill="#FFF"/>`
/** @param {Person} u @param {boolean} on 깼는가 */
function face(u, on) {
  let s = ''
  if (u.on.includes('beard')) s += p('M29 52c4 7 9 8 21 6 12 2 18 1 22-6 1 18-8 31-22 31S28 70 29 52Z', HAIR[u.hair])
  if (on) {
    const dx = u.face === 'lean' ? 1.4 : 0
    s += eyeW(40, 45, dx) + eyeW(61, 45, dx) + line(u.face === 'oh' ? 'M34 32c3-3 8-3 11-1M56 31c4-2 8-2 11 1' : 'M34 34c3-2 7-2 10 0M57 34c3-2 7-2 10 0', 2.4)
    s += line('M50 48c2 3 2 5-1 6', 2.2)
    s += { smile: line('M42 61c5 5 12 5 17 0'), oh: `<ellipse cx="50" cy="63.5" rx="4.6" ry="5.4" fill="#7A2230" ${S}/>`, grin: p('M41 59h19c-1 8-5 11-10 11s-8-4-9-11Z', '#7A2230') + '<path d="M44 60.6h13v2.6H44z" fill="#FFF"/>', lean: line('M44 63c4 2 9 1 13-2'), cat: '' }[u.face] ?? ''
    s += '<ellipse cx="32" cy="56" rx="4.6" ry="3" fill="#F0705F" opacity=".5"/><ellipse cx="69" cy="56" rx="4.6" ry="3" fill="#F0705F" opacity=".5"/>'
  } else {
    s += line('M34 46c3 4 9 4 12 0M55 46c3 4 9 4 12 0', 2.8) + line('M50 49c2 3 2 4-1 5', 2.2)
    s += u.nap === 'back' ? `<ellipse cx="50" cy="65" rx="6" ry="6.6" fill="#7A2230" ${S}/>` : u.nap === 'front' ? line('M44 63c4-2 8-2 12 0') : `<ellipse cx="51" cy="63" rx="3.4" ry="3" fill="#7A2230" ${S}/>`
    if (u.nap === 'left') s += '<path d="M47 65c-3 6-4 9-1 10s4-4 3-9Z" fill="#BFE3F2" stroke="#17151F" stroke-width="1.6"/>'
  }
  if (u.on.includes('mustache')) s += p('M50 57c-5-3-11-1-14 4 5 2 11 1 14-2 3 3 9 4 14 2-3-5-9-7-14-4Z', HAIR[u.hair])
  if (u.on.includes('glasses')) s += `<g fill="${on ? '#FFF' : '#BFD4DA'}" fill-opacity="${on ? '.12' : '.45'}" stroke="${INK}" stroke-width="2.6"><circle cx="40" cy="46" r="9.6"/><circle cx="61" cy="46" r="9.6"/></g>` + line('M49.6 45c1-1 1.200-1 2 0M30 44l-4-1M71 44l4-1')
  if (u.on.includes('mask')) s += p('M31 53c12-5 27-5 39 0 1 11-6 20-19 20S30 65 31 53Z', '#EAF1F2') + line('M31 54l-5-6M70 54l5-6M39 60h23', 1.8)
  if (u.on.includes('phones')) s += line('M25 45C22 14 80 14 77 45', 4.6) + p('M20 41h8v16h-8c-4-3-4-13 0-16Z', '#E8663C') + p('M74 41h8c4 3 4 13 0 16h-8Z', '#E8663C')
  if (u.on.includes('earring')) s += `<circle cx="26" cy="60" r="3" fill="${LAMP}" ${S}/><circle cx="75" cy="60" r="3" fill="${LAMP}" ${S}/>`
  return s
}
const body = (/** @type {Person} */ u, y = 0) => {
  const c = WEAR[u.wear]; let s = p('M41 68h18v14H41Z', SKIN[u.skin]) + p(`M8 134c-1-30 8-48 30-54 6 6 18 6 24 0 22 6 32 24 31 54Z`, c)
  if (u.on.includes('tie')) s += p('M38 79l12 9 12-9 5 5-11 14-6-7-6 7-11-14Z', '#FFF') + p('M46 90h8l3 26-7 8-7-8Z', '#8E2430')
  else if (u.on.includes('scarf')) s += p('M31 76c12 7 26 7 38 0 5 5 5 11 1 15-12 6-28 6-40 0-4-4-4-10 1-15Z', LAMP) + p('M58 92l11-2 4 30-13 2Z', LAMP) + line('M61 113l11-2', 2)
  else if (u.on.includes('pearls')) s += `<g fill="#FFF" stroke="${INK}" stroke-width="1.6">${[[35, 84], [41, 89], [50, 91], [59, 89], [65, 84]].map(([x, z]) => `<circle cx="${x}" cy="${z}" r="3.4"/>`).join('')}</g>`
  else s += line('M38 80c6 8 18 8 24 0', 2.4) + (u.wear % 3 === 1 ? line('M14 108c22 6 50 6 73 0M11 120c25 6 54 6 78 0', 2.2) : u.wear % 3 === 2 ? line('M50 90v40', 2.2) + `<circle cx="54" cy="100" r="1.8" fill="${INK}"/><circle cx="54" cy="113" r="1.8" fill="${INK}"/>` : '')
  return `<g transform="translate(0 ${y})">${s}</g>`
}
const TILT = { left: 'translate(-7 7) rotate(-17 50 74)', right: 'translate(7 7) rotate(17 50 74)', front: 'translate(0 13) rotate(4 50 74) scale(1 .95)', back: 'translate(0 2) rotate(-5 50 74)', book: 'translate(0 3) rotate(-4 50 74)' }
const cat = (/** @type {boolean} */ on) => {
  const g = '#E9A24B', ears = p('M25 34 21 8l20 12Z', g) + p('M76 34l4-26-20 12Z', g), head = p('M22 46c0-18 12-29 29-29s28 11 28 29-11 27-28 27-29-9-29-27Z', g) + line('M45 19v9M51 18v11M57 19v9', 3) + line('M12 50l12 3M11 60l13-1M89 50l-12 3M90 60l-13-1', 2)
  const f = on ? `<ellipse cx="39" cy="45" rx="7" ry="8" fill="#F4F0B8" ${S}/><ellipse cx="62" cy="45" rx="7" ry="8" fill="#F4F0B8" ${S}/><ellipse cx="39" cy="45" rx="2.600" ry="6" fill="${INK}"/><ellipse cx="62" cy="45" rx="2.600" ry="6" fill="${INK}"/>` : line('M32 47c4 4 10 4 14 0M55 47c4 4 10 4 14 0', 2.8)
  return ears + head + f + p('M47 55h7l-3.500 4Z', '#F08A9B') + line('M50.500 59c-2 5-7 5-9 2M50.500 59c2 5 7 5 9 2', 2.2)
}
/** 한 사람 @param {number} i @param {boolean} on */
export function person(i, on) {
  const u = PEOPLE[i % PEOPLE.length]
  if (u.cut === 'cat') return p('M14 134c0-34 12-54 36-54s37 20 37 54Z', '#E9A24B') + line('M22 112c6 1 10 1 14-1M20 122c7 1 12 1 16-1M80 112c-6 1-10 1-14-1M81 122c-7 1-12 1-16-1', 3) + `<g transform="${on ? 'translate(0 7)' : 'translate(0 20) rotate(-7 50 74)'}">${cat(on)}</g>`
  const skin = SKIN[u.skin], ears = p('M27 44c-6-3-9 1-8 6s5 9 9 7Z', skin) + p('M74 44c6-3 9 1 8 6s-5 9-9 7Z', skin), hidden = ['bob', 'long', 'curly', 'perm'].includes(u.cut)
  const head = back(u) + (hidden || u.on.includes('phones') ? '' : ears) + p(HEAD, skin) + face(u, on) + front(u)
  const at = on ? (u.face === 'lean' ? 'translate(3 -7) rotate(5 50 74)' : 'translate(0 -5)') : TILT[/** @type {keyof typeof TILT} */ (u.nap)]
  let s = body(u, on ? -2 : 5) + `<g transform="${at}">${head}</g>`
  if (!on && u.nap === 'book') s += `<g transform="translate(1 3) rotate(-6 50 46)">${p('M20 36c10-6 22-5 30 1 8-6 20-7 31-1v30c-11-5-23-4-31 1-8-5-20-6-30-1Z', '#3E6FC4')}${p('M50 37v30', 'none')}${line('M27 44c6-2 11-2 16 0M58 44c6-2 11-2 16 0M27 52c6-2 11-2 16 0', 2)}</g>`
  if (on && u.on.includes('book')) s += p('M22 104c10-6 20-5 28 1 8-6 18-7 29-1v28H22Z', '#EFE6D3') + line('M50 105v26M29 111c5-2 10-2 14 0M58 111c5-2 10-2 14 0', 2)
  return s
}
/** 의자 등받이. 앞줄이 뒷줄 사람의 아랫부분을 가린다. @param {boolean} on */
export const chair = on => p('M4 132c-2-16 1-27 9-29 24-4 50-4 74 0 8 2 11 13 9 29Z', on ? SEAT_ON : SEAT) + `<path d="M14 110c22-4 50-4 72 0" fill="none" stroke="#FFF" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>`

/** 불이 꺼진 자리의 색. 화면과 그림이 같은 필터를 쓴다. */
export const DIM = '<filter id="dim" color-interpolation-filters="sRGB"><feColorMatrix values=".36 .10 .04 0 .035  .06 .36 .06 0 .035  .07 .12 .42 0 .085  0 0 0 1 0"/></filter><radialGradient id="lamp"><stop offset="0" stop-color="#FFD35C" stop-opacity=".62"/><stop offset=".55" stop-color="#FFD35C" stop-opacity=".26"/><stop offset="1" stop-color="#FFD35C" stop-opacity="0"/></radialGradient>'
/** 객석을 한 장으로. 뒷줄부터 그려 앞줄이 뒷줄을 가린다. @param {{ on: (i: number) => boolean, n: number, cols: number, w: number, h: number, gap?: number }} o */
export function hall({ on, n, cols, w, h, gap = 88 }) {
  const rows = Math.ceil(n / cols), k = w / ((cols - .5) * gap + 40), step = (h / k - 150) / Math.max(1, rows - 1), out = []
  for (let r = 0; r < rows; r++) {
    const mine = Array.from({ length: Math.min(cols, n - r * cols) }, (_, c) => r * cols + c), lit = [], row = []
    for (const [c, i] of mine.entries()) { const at = `translate(${c * gap + (r % 2 ? gap / 2 : 0) - 14} ${r * step + 12})`, a = on(i); if (a) lit.push(`<circle cx="50" cy="58" r="84" fill="url(#lamp)" transform="${at}"/>`); row.push(`<g transform="${at}"${a ? '' : ' filter="url(#dim)"'}>${person(i, a)}<g transform="translate(0 20)">${chair(a)}</g></g>`) }
    out.push(...lit, ...row)
  }
  return `<defs>${DIM}</defs><g transform="scale(${k})">${out.join('')}</g>`
}
