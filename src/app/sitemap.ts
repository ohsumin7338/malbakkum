import type { MetadataRoute } from 'next'
import { bookSlugs, editions, questionSlugs } from '@/lib/data'
import { bookPath, CATEGORY, playPath, questionPath, SITE } from '@/lib/site'
export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  const all = editions()
  if (!all.length || all[0].synthetic) return []
  const lastModified = all[0].syncedAt
  return [
    ...['/', '/findings', `/category/${CATEGORY}`, '/rounds', ...bookSlugs().map(bookPath), ...questionSlugs().map(questionPath)].map(p => ({ url: SITE + p, lastModified })),
    ...all.flatMap(e => e.pairs.map(p => ({ url: SITE + playPath(e.edition, p.id), lastModified: e.syncedAt }))),
  ]
}
