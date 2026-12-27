import type { Metadata } from 'next'
import { Empty } from '@/components/bits'
import Rounds from '@/components/Rounds'
import { latest } from '@/lib/data'
import { SITE } from '@/lib/site'

const title = '오늘 모임 3라운드 진행표', description = '발표 모임에서 바로 쓰는 A4 한 장 진행표입니다. 책 세 권, 청중 질문 여섯 개, 20초 말하기 순서와 문제로 가는 QR을 담습니다.'
export const metadata: Metadata = { title, description, alternates: { canonical: '/rounds' }, openGraph: { title, description, url: '/rounds' } }
export default function Page() {
  const e = latest()
  return e ? <Rounds edition={e} site={SITE} /> : <Empty />
}
