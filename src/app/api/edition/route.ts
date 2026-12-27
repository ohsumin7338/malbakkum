import { latest, syncStatus } from '@/lib/data'
export const dynamic = 'force-dynamic'
export function GET() {
  try { return Response.json({ edition: latest()?.edition ?? null, ...syncStatus() }, { headers: { 'Cache-Control': 'no-store' } }) } catch { return Response.json({ error: 'unavailable' }, { status: 503 }) }
}
