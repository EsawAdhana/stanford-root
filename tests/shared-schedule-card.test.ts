import { describe, expect, it } from 'vitest'
import type { Course, Section } from '@/types/course'
import { readShareLink } from '@/lib/share-link'
import { sharedWeek } from '@/lib/shared-schedule-blocks'
import { cardHours } from '@/lib/schedule-og-card'
import { COLORS, getCalendarColorClasses } from '@/lib/calendar-utils'

function section(classId: number, component: string, days: string, time: string, location?: string): Section {
  return {
    term: 'Winter 2027', classId, sectionNumber: '1', component, units: 4, grading: 'Letter', instructionalMode: 'In Person',
    status: 'Open', enrolled: 0, capacity: 0, waitlist: 0, waitlistMax: 0, startDate: '', endDate: '',
    meetings: days ? [{ days, time, ...(location ? { location } : {}) }] : [{}],
  }
}

function course(id: string, subject: string, code: string, sections: Section[]): Course {
  return { id, subject, code, title: id, sections, terms: ['Winter 2027'] } as unknown as Course
}

const catalog = new Map<string, Course>([
  ['CS222', course('CS222', 'CS', '222', [section(1, 'LEC', 'Tuesday, Thursday', '4:30 PM – 5:20 PM', 'Gates B3')])],
  ['CS106B', course('CS106B', 'CS', '106B', [
    section(10, 'LEC', 'Monday, Wednesday, Friday', '11:30 AM – 12:20 PM', 'Hewlett 200'),
    section(11, 'DIS', 'Tuesday', '9:30 AM – 10:20 AM', 'Gates 100'),
    section(12, 'DIS', 'Thursday', '4:30 PM – 5:20 PM', 'Gates 200'),
  ])],
  ['BIOS215', course('BIOS215', 'BIOS', '215', [section(20, 'LEC', 'Saturday', '9:00 AM – 1:00 PM', 'Alway M106')])],
  ['CS199', course('CS199', 'CS', '199', [section(30, 'INS', '', '')])],
])
const lookup = (id: string) => catalog.get(id) ?? null
const week = (query: string) => sharedWeek(readShareLink(new URLSearchParams(query))!, lookup)

describe('a shared link draws the week the /s calendar draws', () => {
  it('draws the sections the link picked, not the default one', () => {
    const { blocks } = week('t=W27&c=CS106B.10-12')
    expect(blocks.map(b => `${b.day} ${b.start}-${b.end} ${b.location}`).sort()).toEqual([
      'Fri 690-740 Hewlett 200',
      'Mon 690-740 Hewlett 200',
      'Thu 990-1040 Gates 200',
      'Wed 690-740 Hewlett 200',
    ])
  })

  it('puts two classes at the same time side by side', () => {
    const thursday = week('t=W27&c=CS222,CS106B.10-12').blocks.filter(b => b.day === 'Thu')
    expect(thursday.map(b => [b.code, b.colIndex, b.colCount])).toEqual([['CS 222', 0, 2], ['CS 106B', 1, 2]])
  })

  it('uses the color the calendar falls back to for a course with none', () => {
    const [block] = week('t=W27&c=CS222').blocks
    expect(COLORS[block.color]).toBe(getCalendarColorClasses('CS222'))
  })

  it('adds a weekend column only for a class that meets then', () => {
    expect(week('t=W27&c=CS222').columns.map(c => c.key)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
    expect(week('t=W27&c=CS222,BIOS215').columns.map(c => c.key)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
  })

  it('draws nothing for an unscheduled class or one the catalog lacks', () => {
    expect(week('t=W27&c=CS199,NOPE101,CS222').blocks.map(b => b.code)).toEqual(['CS 222', 'CS 222'])
    expect(week('t=W27&c=CS199,NOPE101').blocks).toEqual([])
  })
})

describe('the card shows the hours the classes span', () => {
  const at = (...spans: [number, number][]) => cardHours(spans.map(([s, e]) => ({ start: s * 60, end: e * 60 })))

  it('runs from the first class to the last one when that is a full day', () => {
    expect(at([9.5, 10 + 50 / 60], [16.5, 17 + 20 / 60])).toEqual({ start: 9, end: 18 })
  })

  it('widens a short day inside 8a to 8p', () => {
    expect(at([16.5, 17 + 20 / 60])).toEqual({ start: 12, end: 20 })
    expect(at([8, 9])).toEqual({ start: 8, end: 16 })
    expect(at([12, 13])).toEqual({ start: 8, end: 16 })
  })

  it('keeps early and late classes on the card', () => {
    expect(at([7.5, 8.5])).toEqual({ start: 7, end: 15 })
    expect(at([21, 22])).toEqual({ start: 14, end: 22 })
    expect(at([23, 24])).toEqual({ start: 16, end: 24 })
    expect(at([7, 8], [21, 22.5])).toEqual({ start: 7, end: 23 })
  })

  it('is 8a to 8p with nothing timed', () => {
    expect(cardHours([])).toEqual({ start: 8, end: 20 })
  })
})
