import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import '@fontsource/hahmlet/600.css'
import '@fontsource/hahmlet/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import './globals.css'
import { Mark } from '@/components/bits'
import { latest } from '@/lib/data'
import { genrank, NAME, SITE, TAGLINE } from '@/lib/site'

const DESC = '로맨스 소설만 읽는 사람에게 리더십 책까지 권하려면? 실제 추천 기록으로 두 사람 사이에 책을 놓고, 건너갈 때마다 말을 바꿔 보는 1분 말하기 연습입니다.'
export function generateMetadata(): Metadata {
  const e = latest()
  return {
    metadataBase: new URL(SITE), title: { default: `${NAME} | ${TAGLINE}`, template: `%s | ${NAME}` }, description: DESC,
    openGraph: { siteName: NAME, locale: 'ko_KR', type: 'website', title: TAGLINE, description: DESC }, twitter: { card: 'summary_large_image' },
    robots: !e || e.synthetic ? { index: false, follow: false } : { index: true, follow: true },
  }
}
export const viewport: Viewport = { themeColor: '#F5F7F7', width: 'device-width', initialScale: 1 }

export default function Layout({ children }: { children: React.ReactNode }) {
  const e = latest()
  return (
    <html lang="ko">
      <body>
        <a className="hidden" href="#main">본문으로 바로가기</a>
        {e?.synthetic && <p className="rehearsal">내부 리허설: 책, 질문, 숫자가 모두 가상입니다</p>}
        <header className="wrap top">
          <Link className="logo" href="/"><Mark />{NAME}</Link>
          <nav aria-label="주요 메뉴"><Link href="/findings">못 건넌 책</Link><Link href="/relay">접어 넘기기</Link><Link href="/rounds">모임 진행표</Link></nav>
        </header>
        {children}
        <footer className="wrap foot">
          {e?.synthetic ? <p>가상 테스트 자료로 동작 중입니다.</p> : <p>데이터 출처: <a href={genrank.category}>GenRank.com</a> API. AI가 언급한 기록이며 품질이나 판매 순위가 아닙니다.</p>}
          <p><Link href="/data">자료 상태와 갱신 기록</Link></p>
<p>쓴 문장은 서버로 보내지 않습니다. 저장을 눌러야만 이 브라우저에 남습니다. 연습한 날짜, 문제 번호, 책장에 꽂힌 책 번호는 자동으로 이 브라우저에만 남습니다.</p>
        </footer>
      </body>
    </html>
  )
}
