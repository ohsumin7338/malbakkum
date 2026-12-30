import type { Metadata } from 'next'
import { Empty, Source } from '@/components/bits'
import Finder from '@/components/Finder'
import { latest } from '@/lib/data'
import { count } from '@/core/words.mjs'
const title = '소개할 책 고르기', description = 'AI가 열두 번 넘게 소개한 책마다 객석이 열려 있습니다. 한 낱말에 몇 명이 잠드는지 보고, 내일 소개할 책을 골라 연습하세요.'
export const metadata: Metadata = { title, description, alternates: { canonical: '/books' }, openGraph: { title, description, url: '/books' } }
export default function Books() {
  const e = latest(); if (!e) return <Empty />
  const rows = e.books.map(b => { const w = b.words[0]; return { slug: b.slug, name: b.name, n: b.n, word: w.f, hit: count(w.b), of: b.seats.length } })
  return <main id="main" className="wrap page"><div><h1>내일 어떤 책을 소개하나요?</h1><p className="lead">책마다 객석이 다릅니다. 숫자는 그 책의 가장 흔한 말 한마디에 잠드는 사람입니다.</p></div><Finder rows={rows} /><Source e={e} /></main>
}
