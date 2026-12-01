import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SchedulePageShell } from '@/components/schedule-page-shell'
import { SharedScheduleView } from '@/components/shared-schedule-view'
import { displayCode, readShareLink, shareLinkPath } from '@/lib/share-link'
import { SITE_URL } from '@/lib/site'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams
  const shared = readShareLink({
    get: name => {
      const value = params[name]
      return typeof value === 'string' ? value : null
    },
  })
  // Every link is someone's schedule, and the URL space is unbounded.
  const robots = { index: false, follow: false }
  const path = shared && shareLinkPath(shared.term, shared.entries)
  if (!shared || !path) {
    return {
      title: 'Shared schedule on Stanford Root',
      description: 'A Stanford class schedule shared from Stanford Root.',
      robots,
    }
  }

  // What a group chat shows: the sharer's words over a picture of their week.
  // Next replaces the root layout's openGraph and twitter objects whole, so
  // site name and type are set again here.
  const season = shared.term.split(' ')[0]
  const title = `See my ${season} schedule`
  const description = `${shared.term}: ${shared.entries.map(e => displayCode(e.id)).join(', ')}`
  const image = {
    url: path.replace(/^\/s\?/, '/s/image?'),
    width: 1200,
    height: 630,
    alt: `A weekly calendar of ${description}`,
  }
  return {
    title: 'Shared schedule on Stanford Root',
    description,
    robots,
    openGraph: { title, description, url: `${SITE_URL}${path}`, siteName: 'Stanford Root', type: 'website', images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

export default function SharedSchedulePage() {
  return (
    <Suspense fallback={<SchedulePageShell />}>
      <SharedScheduleView />
    </Suspense>
  )
}
