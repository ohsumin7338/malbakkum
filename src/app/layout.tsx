import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import '@fontsource/bagel-fat-one/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import './globals.css'
import { Mark } from '@/components/bits'
import { latest } from '@/lib/data'
import { genrank, NAME, num, SITE, TAGLINE } from '@/lib/site'

export function generateMetadata(): Metadata {
  const e = latest(), description = `내일 책을 소개하나요? AI가 책을 소개한 ${num(e?.intros ?? 0)}편이 객석에 앉아 있습니다. 자기가 한 말을 들으면 자고, 깨어나면 질문을 합니다. 네 번 대답하면 나만 할 수 있는 30초 책 소개가 완성됩니다.`
  return { metadataBase: new URL(SITE), title: { default: `${NAME} | ${TAGLINE}`, template: `%s | ${NAME}` }, description, openGraph: { siteName: NAME, locale: 'ko_KR', type: 'website', title: TAGLINE, description }, twitter: { card: 'summary_large_image' }, robots: e ? { index: true, follow: true } : { index: false, follow: false } }
}
export const viewport: Viewport = { themeColor: '#211E2E', width: 'device-width', initialScale: 1 }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko"><body>
      <a className="hidden" href="#main">본문으로 바로가기</a>
      <header className="wrap top wide"><Link className="logo" href="/"><Mark />{NAME}</Link><nav aria-label="주요 메뉴"><Link href="/books">책 고르기</Link><Link href="/never">AI가 안 한 말</Link></nav></header>
      {children}
      <footer className="wrap foot">
        <p>데이터 출처: <a href={genrank.category}>GenRank.com</a> API. AI가 한 말의 기록이며 책의 품질이나 판매 순위가 아닙니다.</p>
        <p>대본은 서버로 보내지 않습니다. “이 브라우저에 남기기”를 눌러야 이 브라우저에만 남습니다. 보낸 주소에는 대본이 들어 있습니다.</p>
        <p><Link href="/data">자료 상태와 갱신 기록</Link></p>
      </footer>
    </body></html>
  )
}
