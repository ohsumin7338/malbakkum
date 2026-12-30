import type { MetadataRoute } from 'next'
import { latest } from '@/lib/data'
import { bookPath, questionPath, SITE } from '@/lib/site'
export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap { const e = latest(); if (!e) return []; const used = new Set(e.books.flatMap(b => b.seats.map(s => s.q))); return ['/', '/books', '/never', '/data', ...e.books.map(b => bookPath(b.slug)), ...e.questions.filter((_, i) => used.has(i)).map(q => questionPath(q.slug))].map(p => ({ url: SITE + p, lastModified: e.syncedAt })) }
