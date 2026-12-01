import type { Course } from '@/types/course'
import type { SharedSchedule } from '@/lib/share-link'
import { parseMeetingTimes, timeToMinutes } from '@/lib/schedule-utils'
import { ALL_DAYS, COLORS, hashString, layoutDayEvents, visibleDays, type CalendarDay, type ColorKey } from '@/lib/calendar-utils'
import { gridRange } from '@/components/time-grid'
import { decodeHtmlEntities } from '@/lib/utils'

export type SharedBlock = {
  courseId: string
  code: string
  location: string
  day: CalendarDay
  start: number
  end: number
  colIndex: number
  colCount: number
  color: ColorKey
}

export type SharedWeek = {
  blocks: SharedBlock[]
  columns: { key: CalendarDay; label: string }[]
  startMinutes: number
  endMinutes: number
}

const COLOR_KEYS = Object.keys(COLORS) as ColorKey[]

/**
 * A shared link's week as calendar-view.tsx draws it, for a page with no browser
 * store: the same picked sections, the same day columns, the same overlap columns
 * and the same colors, since a shared course carries no color of its own and the
 * calendar falls back to hashing its id.
 */
export function sharedWeek(shared: SharedSchedule, lookup: (id: string) => Course | null): SharedWeek {
  const events: Omit<SharedBlock, 'colIndex' | 'colCount'>[] = []
  for (const entry of shared.entries) {
    const course = lookup(entry.id)
    if (!course) continue
    const code = `${course.subject} ${course.code}`
    const picked = { ...course, selectedTerm: shared.term, selectedSectionIds: entry.selectedSectionIds }
    for (const m of parseMeetingTimes(picked, shared.term)) {
      if (!m.startTime || !m.endTime) continue
      const start = timeToMinutes(m.startTime)
      const end = timeToMinutes(m.endTime)
      if (!start || !end || end <= start) continue
      for (const day of m.days || []) {
        if (!ALL_DAYS.some(d => d.key === day)) continue
        events.push({
          courseId: course.id,
          code,
          location: m.location ? decodeHtmlEntities(m.location) : '',
          day: day as CalendarDay,
          start,
          end,
          color: COLOR_KEYS[hashString(course.id) % COLOR_KEYS.length],
        })
      }
    }
  }
  const { startMinutes, endMinutes } = gridRange(events)
  const blocks = ALL_DAYS.flatMap(({ key }) => layoutDayEvents(events.filter(e => e.day === key)))
  return { blocks, columns: visibleDays(events.map(e => e.day)), startMinutes, endMinutes }
}
