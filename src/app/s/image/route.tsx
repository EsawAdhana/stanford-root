import type { NextRequest } from 'next/server'
import { getCourseFromDump } from '@/lib/catalog-dump'
import { readShareLink } from '@/lib/share-link'
import { sharedWeek } from '@/lib/shared-schedule-blocks'
import { renderScheduleCard } from '@/lib/schedule-og-card'
import type { Course } from '@/types/course'

/**
 * The link preview image for a shared schedule: /s/image takes the same query
 * as /s and draws that week. A file-based opengraph-image cannot see the query,
 * which is why this is a route of its own, and /s points its og:image here.
 */
export async function GET(request: NextRequest) {
  const shared = readShareLink(request.nextUrl.searchParams)
  if (!shared) return new Response('Not a share link', { status: 404 })

  const courses = new Map<string, Course | null>(
    await Promise.all(shared.entries.map(async e => [e.id, await getCourseFromDump(e.id)] as const)),
  )
  const week = sharedWeek(shared, id => courses.get(id) ?? null)

  // A link is a snapshot, but its picture reads the catalog, so a day is as
  // long as the CDN keeps it before a refreshed catalog can redraw it.
  return renderScheduleCard(shared.term, week, {
    headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
  })
}
