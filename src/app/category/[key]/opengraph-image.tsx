import { latest } from '@/lib/data'
import { card, footOf, size as s } from '@/lib/og'
import { CATEGORY } from '@/lib/site'
export const size = s, contentType = 'image/png', alt = '이번 주 도서 문제'
export const generateStaticParams = () => [{ key: CATEGORY }]
export default function Image() { const e = latest(); return card({ title: '이번 주 도서 문제', lines: [...new Set((e?.pairs ?? []).map(p => p.book.name))].slice(0, 2).map((n, i) => [String(i + 1), n]), foot: footOf(e) }) }
