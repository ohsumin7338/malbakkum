import Link from 'next/link'
import type { Edition } from '@/core/edition.mjs'
import { bookPath, day, genrank, num, shortDay } from '@/lib/site'

/** 로고: 객석에서 혼자 깬 얼굴 */
export const Mark = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#FFD35C" /><circle cx="13" cy="19" r="6" fill="#FFF" stroke="#17151F" strokeWidth="2.4" /><circle cx="27" cy="19" r="6" fill="#FFF" stroke="#17151F" strokeWidth="2.4" /><circle cx="13.500" cy="19.500" r="2.600" fill="#17151F" /><circle cx="27.500" cy="19.500" r="2.600" fill="#17151F" /><ellipse cx="20" cy="30" rx="3" ry="3.600" fill="#8E2430" stroke="#17151F" strokeWidth="2" /></svg>
)
export const Source = ({ e }: { e: Edition }) => <p className="note">출처: <a href={genrank.category}>GenRank.com</a> {day(e.edition)} 측정 주까지 {e.weeks.length}주 동안의 AI 답 {num(e.answers)}편. 책을 소개한 대목은 {num(e.intros)}편입니다.</p>
export const Method = ({ e }: { e: Edition }) => (
  <section aria-labelledby="how">
    <h2 id="how">객석은 이렇게 채웁니다</h2>
    <dl style={{ maxWidth: '64ch' }}>
      <dt>관객 한 명은 누구인가요?</dt><dd>GenRank.com이 매주 AI 서비스에 묻는 책 질문 {e.questions.length}개의 답에서, 그 책을 소개한 대목 한 편입니다. 최근 주부터 질문마다 돌아가며 최대 24편을 앉힙니다. 얼굴은 그림이고 실제 사람이 아닙니다.</dd>
      <dt>왜 잠드나요?</dt><dd>내 대본에 그 답이 이미 쓴 낱말이 들어 있으면 잠듭니다. 조사와 어미를 떼고 견줍니다. 제목과 저자 이름, “책”이나 “추천” 같은 누구나 쓰는 말은 세지 않습니다.</dd>
      <dt>깨어 있으면 좋은 소개인가요?</dt><dd>AI가 아직 안 한 말이라는 뜻입니다. 말솜씨나 실제 청중의 반응을 재지 않습니다. 언급 횟수도 책의 품질이나 판매 순위가 아닙니다.</dd>
    </dl>
  </section>
)
export const BookLink = ({ slug, name }: { slug: string; name: string }) => <Link href={bookPath(slug)}>『{name}』</Link>
export const Empty = () => <main id="main" className="wrap page"><div><h1>아직 객석이 비어 있습니다</h1><p className="lead">GenRank.com의 측정 자료를 받기 전입니다. 지어낸 관객으로 채우지 않습니다. 잠시 뒤 다시 열어 주세요.</p></div></main>
export { shortDay }
