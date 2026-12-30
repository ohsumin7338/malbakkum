const raw = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
export const SITE = raw.replace(/\/+$/, '')
export const NAME = '말바꿈'
export const TAGLINE = 'AI가 이미 한 말을 하면, 객석이 잠듭니다'
export const WHAT = '내일 책을 소개할 사람이, AI가 한 말을 내 이야기로 바꿔 객석을 깨우는 1분 말하기 연습'
const G = 'https://www.genrank.com/ko-kr'
export const genrank = { home: G, question: (slug: string) => `${G}/q/${encodeURIComponent(slug)}`, book: (slug: string) => `${G}/e/${encodeURIComponent(slug)}`, category: `${G}/c/content-books` }
/** 국립중앙도서관 국가자료종합목록 */
export const library = (title: string) => `https://www.nl.go.kr/kolisnet/search/searchResultAllList.do?tab=ALL&keywordType1=total&keyword1=${encodeURIComponent(title)}`
export const bookPath = (slug: string) => `/book/${encodeURIComponent(slug)}`
export const questionPath = (slug: string) => `/question/${encodeURIComponent(slug)}`
export const day = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일` }
export const shortDay = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${m}월 ${d}일` }
export const num = (n: number) => n.toLocaleString('ko-KR')
