const raw = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
export const SITE = raw.replace(/\/+$/, '')
export const NAME = '말바꿈'
export const TAGLINE = '같은 책인데, 누구에게 한 말일까요?'
export const WHAT = '발표 모임 전날 밤, 같은 책을 두 사람에게 다르게 소개해 보는 1분 말하기 연습'
export const CATEGORY = 'content-books'

const G = 'https://www.genrank.com/ko-kr'
export const genrank = {
  home: G,
  question: (slug: string) => `${G}/q/${encodeURIComponent(slug)}`,
  book: (slug: string) => `${G}/e/${encodeURIComponent(slug)}`,
  category: `${G}/c/${CATEGORY}`,
}
export const playPath = (edition: string, id: string) => `/play/${edition}/${id}`
export const bookPath = (slug: string) => `/book/${encodeURIComponent(slug)}`
export const questionPath = (slug: string) => `/question/${encodeURIComponent(slug)}`
export const day = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일` }
export const shortDay = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${m}월 ${d}일` }
