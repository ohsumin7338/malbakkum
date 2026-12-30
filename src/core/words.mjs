// @ts-check
// AI의 답에서 책 한 권을 소개한 대목만 떼어 낱말로 바꾸고, 내 말과 겹치는 낱말을 찾는다.
// 답변 원문은 남기지 않는다. 낱말과 그 낱말을 한 답의 자리 번호만 남긴다. 브라우저와 수집기가 같은 규칙을 쓴다.

const JOSA = ['으로부터', '에서부터', '이라고는', '에서는', '에게서', '으로써', '으로서', '이라는', '이라고', '에게는', '까지도', '에서도', '으로는', '으로도', '이지만', '이면서', '입니다', '이에요', '라는', '라고', '에서', '에게', '한테', '께서', '으로', '로서', '로써', '부터', '까지', '처럼', '보다', '마다', '조차', '이나', '이며', '이고', '이란', '이자', '인데', '이다', '예요', '에는', '에도', '와의', '과의', '와는', '과는', '로는', '만의', '만을', '만이', '은', '는', '이', '가', '을', '를', '의', '에', '와', '과', '도', '로', '만', '인', '나', '며', '고', '란']
const HADA = ['하였습니다', '했습니다', '합니다', '되었습니다', '됩니다', '스럽게', '스러운', '스럽고', '하면서', '하는', '하게', '하고', '하며', '하기', '하여', '하지', '한다', '하다', '했던', '했다', '되는', '되어', '되며', '된다', '되고', '됐다', '적으로', '적이고', '적이며', '적인', '적', '한', '함', '해', '할', '된', '될', '롭게', '로운', '로움']

/** @param {string} w @param {string[]} list */
const cut = (w, list) => { for (const e of list) if (w.length - e.length >= 2 && w.endsWith(e)) return w.slice(0, -e.length); return w }
/** 조사와 흔한 어미를 뗀 줄기. 두 글자보다 짧아지면 떼지 않는다. @param {string} w */
export const stem = w => cut(cut(w.normalize('NFC'), JOSA), HADA)
/** @param {string} w 이름씨로 쓰인 꼴인가 */
export const nounForm = w => { const a = cut(w, JOSA); return cut(a, HADA) === a }

// 누구나 쓰는 말. 겹쳐도 관객이 잠들지 않는다.
const STOP = new Set(('책 좋아한다면 좋아한 받았습니다 했습니다 하던 그날 다음 책입니다 작품 작품입니다 이야기 소설 도서 추천 추천해 추천드 소개 내용 이유 특징 경우 정도 때문 사람 사람들 자신 우리 여러분 저는 제가 나는 내가 그것 이것 무엇 누구 어디 언제 어떻게 어떤 얼마 이런 그런 저런 모든 여러 다른 같은 많은 많이 좋은 좋습니다 좋아요 좋아하 좋아 좋고 좋을 가장 매우 아주 정말 특히 함께 통해 위해 대해 대한 관한 관해 따라 따르 있는 있습니다 있어요 있어 있고 있으 있게 있다 있던 없는 없이 없습니다 없어 없고 입니다 합니다 됩니다 그리고 그러나 하지만 그래서 또한 또는 다만 물론 혹은 이를 이는 그의 그녀 그는 이후 이전 지금 요즘 오늘 처음 다시 먼저 바로 조금 계속 항상 자주 이미 아직 모두 하나 하나의 가지 가지고 번째 읽기 읽는 읽을 읽고 읽어 읽었 읽으 읽히 싶다면 싶은 싶을 싶어 만드 만들 보는 보여 보세 보고 봅니다 되었 되는 되어 하는 하게 하기 하면 해요 줍니다 주는 주고 드립니 드릴게 알려 원하 원한 필요 가능 시리즈 선택 목록 순위 부분 대표 제목 저자 작가 지음 출간 출판 출판사 서점 분야 분류 기준 아니라 아니 아닌 이며 그중 중에 중에서 속에서 속에 사이 사이에 동안 이상 이하 만큼 정리 확인 참고 링크 출처 년에 년대 라면 관심 있다면 한번 꼭 권입니 권의 권은 이라 라는 그리 오는 가는 나온 나오 나는 받은 받는 담은 담긴 담아 다룬 다루 다룹니다 그린 그려 풀어낸 풀어 쓰인 쓰는 쓴 느낄 느끼 만한 분에게 분께 분들 추천합니다 추천해요 입문 입문용 입문자 독자 독자들 이번 매주 수도 것이 것은 것을 것도 점이 점을 때는 때문에 중요 생각 생각해 생각하 마음 한국 국내 유명 인기 베스트셀러 종합 분량 장르 설명 설명하').split(' ').flatMap(w => [w, stem(w)]))
/** @param {string} t @returns {string[]} */
export const tokens = t => t.normalize('NFC').match(/[가-힣]{2,}/g) ?? []
const SHORT = new Set([...'책것수때분저나내그이말글줄쪽장권번년중더날곳'])
/** 누구나 쓰는 말인가. ‘책을’처럼 한 글자에 조사가 붙은 말도 본다. @param {string} w */
export const common = w => STOP.has(w) || STOP.has(stem(w)) || JOSA.some(e => w.length === e.length + 1 && w.endsWith(e) && SHORT.has(w[0]))
/** 꾸밈 기호와 링크를 걷어 낸다. @param {string} t */
export const plain = t => t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/[*_#`>|]+/g, ' ').replace(/[ \t]+/g, ' ')

/** @param {string} n */
const bare = n => n.replace(/\s*\([^()]*\)\s*$/, '').replace(/^[《『〈「\s]+|[》』〉」\s]+$/g, '').trim()
/**
 * 답 하나에서 책마다 소개한 대목. 제목이 처음 나온 곳부터 다음 책 제목이 나오기 전까지다.
 * @param {string} text @param {{ id: string, name: string }[]} entities @returns {Map<string, string>}
 */
export function passages(text, entities, max = 420) {
  const t = plain(text)
  /** @type {{ id: string, at: number, end: number }[]} */
  const found = []
  for (const e of entities) {
    const b = bare(e.name), names = [...new Set([b, b.split(/\s*[:：,]\s*/)[0]])].filter(n => n.length >= 2)
    let at = -1, len = 0
    for (const n of names) { const i = t.indexOf(n); if (i >= 0 && (at < 0 || i < at)) { at = i; len = n.length } }
    if (at >= 0) found.push({ id: e.id, at, end: at + len })
  }
  found.sort((a, b) => a.at - b.at || b.end - a.end)
  const out = new Map()
  found.forEach((f, i) => {
    const next = found.slice(i + 1).find(g => g.at >= f.end), s = t.slice(f.end, Math.min(next ? next.at : t.length, f.end + max)).trim()
    if (tokens(s).length >= 3) out.set(f.id, s)
  })
  return out
}

/** @typedef {{ s: string, f: string, b: number, t: number }} Word s 줄기, f 보여 줄 꼴, b 그 말을 한 자리(비트), t 전체 소개에서 나온 횟수 */
/** @param {string} a @param {string} b 한쪽이 다른 쪽의 앞부분이면 같은 말 */
const same = (a, b) => a === b || (a.length > 2 && b.length > 2 && (a.startsWith(b) || b.startsWith(a)))
/** 내 문장의 낱말 가운데 객석이 이미 한 말 @param {string} text @param {Word[]} vocab @param {string} title @returns {{ at: number, end: number, word: Word }[]} */
export function heard(text, vocab, title) {
  const skip = new Set(tokens(title).map(stem)), out = []
  for (const m of text.normalize('NFC').matchAll(/[가-힣]{2,}/g)) {
    const s = stem(m[0]); if (common(m[0]) || skip.has(s) || title.replaceAll(' ', '').includes(m[0])) continue
    const word = vocab.find(v => v.s === s) ?? vocab.find(v => same(v.s, s)); if (word) out.push({ at: m.index, end: m.index + m[0].length, word })
  }
  return out
}
/** 보여 줄 이름표. 이름씨에만 붙는 조사는 떼고 보여 준다. @param {string} s @param {string} f */
export const label = (s, f) => (f.startsWith(s) && /^(을|를|의|과|와|에|가|도|으로|에서|에게|에는)$/.test(f.slice(s.length)) ? s : f)
/** 켜진 비트 수 @param {number} b */
export const count = b => { let n = 0; for (; b; b &= b - 1) n++; return n }
/** 이 말을 들으면 잠드는 자리 @param {string} text @param {Word[]} vocab @param {string} title */
export const asleep = (text, vocab, title) => heard(text, vocab, title).reduce((b, h) => b | h.word.b, 0)
