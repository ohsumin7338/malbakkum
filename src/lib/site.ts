const raw = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
export const SITE = raw.replace(/\/+$/, '')
export const NAME = '말바꿈'
export const TAGLINE = '취향이 다른 두 사람, 책 몇 권이면 이어질까요?'
export const WHAT = '발표 모임 전날 밤, 취향이 다른 두 사람 사이에 책을 놓고 말을 이어받아 건너가 보는 1분 말하기 연습'
export const WHAT_ONE = '같은 책 한 권을 두 사람에게 다르게 소개해 보는 1분 말하기 연습'
export const CATEGORY = 'content-books'

const G = 'https://www.genrank.com/ko-kr'
export const genrank = {
  home: G,
  question: (slug: string) => `${G}/q/${encodeURIComponent(slug)}`,
  book: (slug: string) => `${G}/e/${encodeURIComponent(slug)}`,
  category: `${G}/c/${CATEGORY}`,
}
/** 국립중앙도서관 국가자료종합목록. 전국 도서관의 소장 자료를 함께 찾는다. */
export const library = (title: string) => `https://www.nl.go.kr/kolisnet/search/searchResultAllList.do?tab=ALL&keywordType1=total&keyword1=${encodeURIComponent(title)}`
export const playPath = (edition: string, id: string) => `/play/${edition}/${id}`
export const wayPath = (from: string, to: string) => `/way/${encodeURIComponent(from)}/${encodeURIComponent(to)}`
export const bookPath = (slug: string) => `/book/${encodeURIComponent(slug)}`
export const questionPath = (slug: string) => `/question/${encodeURIComponent(slug)}`
export const day = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일` }
export const shortDay = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${m}월 ${d}일` }
