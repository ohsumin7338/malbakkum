import type { Edition } from '@/core/edition.mjs'
import { findingOf } from '@/core/finding.mjs'
import type { Row } from '@/components/Finder'
import { genrank, playPath } from './site'
export const rowsOf = (e: Edition): Row[] => e.pairs.map(p => ({ id: p.id, path: playPath(e.edition, p.id), book: p.book.name, a: p.a.slug, b: p.b.slug, at: p.a.text, bt: p.b.text, ah: `${p.a.hits}/${p.a.n}`, bh: `${p.b.hits}/${p.b.n}`, lead: findingOf(p).lead, urls: e.synthetic ? null : [genrank.book(p.book.slug), genrank.question(p.a.slug), genrank.question(p.b.slug)] }))
