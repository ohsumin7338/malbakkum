// @ts-check
// AI 답에서 한 대상을 소개한 대목만 떼어 낱말로 바꾼다. 답변 원문은 남기지 않고 낱말과 답 번호만 남긴다.

const JOSA = ['으로부터', '에서부터', '이라고는', '에서는', '에게서', '으로써', '으로서', '이라는', '이라고', '에게는', '까지도', '에서도', '으로는', '으로도', '이지만', '이면서', '라는', '라고', '에서', '에게', '한테', '께서', '으로', '로서', '로써', '부터', '까지', '처럼', '보다', '마다', '조차', '이나', '이며', '이고', '이란', '이자', '인데', '이다', '입니다', '이에요', '예요', '에는', '에도', '와의', '과의', '와는', '과는', '로는', '만의', '만을', '만이', '은', '는', '이', '가', '을', '를', '의', '에', '와', '과', '도', '로', '만', '인', '나', '며', '고', '란']
const HADA = ['하였습니다', '했습니다', '합니다', '되었습니다', '됩니다', '스럽게', '스러운', '스럽고', '하면서', '하는', '하게', '하고', '하며', '하기', '하여', '하지', '한다', '하다', '했던', '했다', '되는', '되어', '되며', '된다', '되고', '됐다', '적으로', '적이고', '적이며', '적인', '적', '한', '함', '해', '할', '된', '될', '롭게', '로운', '로움']

/** 조사와 흔한 어미를 뗀 줄기. 두 글자보다 짧아지면 떼지 않는다. @param {string} w */
export function stem(w) {
  let s = w.normalize('NFC')
  for (const list of [JOSA, HADA]) for (const e of list) if (s.length - e.length >= 2 && s.endsWith(e)) { s = s.slice(0, -e.length); break }
  return s
}

/** @param {string} t @returns {string[]} */
export const tokens = t => t.normalize('NFC').match(/[가-힣]{2,}|[A-Za-z]{3,}/g) ?? []

/** 꾸밈 기호와 링크를 걷어 낸다. @param {string} t */
export const plain = t => t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/[*_#`>|]+/g, ' ').replace(/[ \t]+/g, ' ')

const bare = n => n.replace(/\s*\([^()]*\)\s*$/, '').replace(/^[《『〈「\s]+|[》』〉」\s]+$/g, '').trim()

/**
 * 답 하나에서 대상마다 소개한 대목. 이름이 처음 나온 곳부터 다음 이름이 나오기 전까지다.
 * @param {string} text @param {{ id: string, name: string }[]} entities
 * @returns {Map<string, string>}
 */
export function passages(text, entities, max = 420) {
  const t = plain(text), found = []
  for (const e of entities) {
    const names = [...new Set([bare(e.name), ...bare(e.name).split(/\s*[:：,]\s*/).slice(0, 1)])].filter(n => n.length >= 2)
    let at = -1, len = 0
    for (const n of names) { const i = t.indexOf(n); if (i >= 0 && (at < 0 || i < at)) { at = i; len = n.length } }
    if (at >= 0) found.push({ id: e.id, at, end: at + len })
  }
  found.sort((a, b) => a.at - b.at || b.end - a.end)
  const out = new Map()
  found.forEach((f, i) => { const next = found.slice(i + 1).find(g => g.at >= f.end); const s = t.slice(f.end, Math.min(next ? next.at : t.length, f.end + max)).trim(); if (s.length >= 12) out.set(f.id, s) })
  return out
}
