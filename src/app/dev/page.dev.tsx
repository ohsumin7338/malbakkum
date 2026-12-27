// 개발 서버에서만 존재하는 화면. 가상 자료로 연습 전체를 돌려 본다.
import { SITE } from '@/lib/site'
import Practice from '@/components/Practice'
import { syntheticEdition } from '../../../scripts/rehearsal-data.mjs'
import type { Edition } from '@/core/edition.mjs'
export default function Dev() {
  const e = syntheticEdition('2026-12-27') as Edition
  return <main id="main" className="wrap"><p className="rehearsal">개발 전용: 모두 가상 자료입니다</p><Practice edition={e} pair={e.pairs[0]} site={SITE} /></main>
}
