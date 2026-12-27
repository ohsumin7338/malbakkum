import type { MetadataRoute } from 'next'
import { latest } from '@/lib/data'
import { SITE } from '@/lib/site'
export const dynamic = 'force-static'
export default function robots(): MetadataRoute.Robots {
  const e = latest()
  return e?.synthetic ? { rules: { userAgent: '*', disallow: '/' } } : { rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE}/sitemap.xml` }
}
