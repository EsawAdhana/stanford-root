import { ImageResponse } from 'next/og'
import { BG, BORDER_50, CARD, CARDINAL, FG, MUTED, OG_SIZE, loadGoogleFont } from '@/lib/og-card'
import type { SharedWeek } from '@/lib/shared-schedule-blocks'
import type { ColorKey } from '@/lib/calendar-utils'

/**
 * The link preview for /s: the shared page's calendar card, in the dark theme.
 *
 * It is the same grid calendar-view.tsx draws (day columns, hour rail, blocks
 * with the class code and room, in the calendar's colors), fitted to 1200x630.
 * Two things differ from the page, both for a card a chat shows at about 500px
 * wide. The hours run from the first class to the last rather than the page's
 * 8a to 8p, so the blocks come out about a third taller, and the class list
 * beside the calendar is left out.
 */

const { width: W, height: H } = OG_SIZE
const BORDER = '#383633' //     --border  30 5% 21%
const HEADER_H = 72
const PAD = 22
const TERM_H = 54
const DAYS_H = 40
const RAIL_W = 64
const CARD_W = W - PAD * 2
const GRID_W = CARD_W - 2 // the card's two side borders
const GRID_H = H - HEADER_H - PAD * 2 - TERM_H - DAYS_H - 4 // card top/bottom border and the two row borders
const MIN_HOURS = 8

// Tailwind 500 and 50 for each calendar color. A block is bg-{c}-500/15 with a
// border-{c}-500/40 and text-{c}-50 in dark mode.
const SWATCH: Record<ColorKey, { base: string; text: string }> = {
  sky: { base: '#0ea5e9', text: '#f0f9ff' },
  indigo: { base: '#6366f1', text: '#eef2ff' },
  violet: { base: '#8b5cf6', text: '#f5f3ff' },
  fuchsia: { base: '#d946ef', text: '#fdf4ff' },
  rose: { base: '#f43f5e', text: '#fff1f2' },
  orange: { base: '#f97316', text: '#fff7ed' },
  amber: { base: '#f59e0b', text: '#fffbeb' },
  emerald: { base: '#10b981', text: '#ecfdf5' },
}

/** `top` at `alpha` over `under`, as one opaque color. */
function over(top: string, alpha: number, under: string): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const mixed = [0, 1, 2].map(i => Math.round(channel(top, i) * alpha + channel(under, i) * (1 - alpha)))
  return `#${mixed.map(v => v.toString(16).padStart(2, '0')).join('')}`
}

// A day column is bg-background/30 over the card; hour lines are border/40.
const COLUMN_BG = over(BG, 0.3, CARD)
const HOUR_LINE = over(BORDER, 0.4, COLUMN_BG)

/**
 * Whole hours from the first class's start to the last one's end. A shorter
 * day than MIN_HOURS is widened around its classes, kept inside the calendar's
 * own 8a to 8p where it fits, so one 4:30 class shows 12p to 8p rather than a
 * block filling the card or an evening of empty rows. With no timed class it
 * is 8a to 8p.
 */
export function cardHours(blocks: { start: number; end: number }[]): { start: number; end: number } {
  if (blocks.length === 0) return { start: 8, end: 20 }
  const first = Math.floor(Math.min(...blocks.map(b => b.start)) / 60)
  const last = Math.ceil(Math.max(...blocks.map(b => b.end)) / 60)
  const span = Math.max(MIN_HOURS, last - first)
  const centered = Math.floor((first + last - span) / 2)
  const start = Math.max(Math.min(first, 8), Math.min(centered, Math.max(last, 20) - span))
  return { start, end: start + span }
}

type Fonts = { serif: ArrayBuffer | null; sans: ArrayBuffer | null; sansSemi: ArrayBuffer | null }
let fontCache: Fonts | null = null

/** Fetched once per server instance; a failed fetch is tried again on the next card. */
async function fonts(): Promise<Fonts> {
  if (fontCache) return fontCache
  const [serif, sans, sansSemi] = await Promise.all([
    loadGoogleFont('Instrument+Serif'),
    loadGoogleFont('Inter:wght@400'),
    loadGoogleFont('Inter:wght@600'),
  ])
  const loaded = { serif, sans, sansSemi }
  if (serif && sans && sansSemi) fontCache = loaded
  return loaded
}

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}${h >= 12 && h < 24 ? 'p' : 'a'}`

export async function renderScheduleCard(term: string, week: SharedWeek, init?: ResponseInit) {
  const { serif, sans, sansSemi } = await fonts()
  const { start, end } = cardHours(week.blocks)
  const hourH = GRID_H / (end - start)
  const colW = (GRID_W - RAIL_W) / week.columns.length
  const y = (minutes: number) => ((minutes - start * 60) / 60) * hourH
  const dayIndex = new Map(week.columns.map((c, i) => [c.key, i]))
  const hours = Array.from({ length: end - start + 1 }, (_, i) => start + i)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: BG,
          color: FG,
          fontFamily: sans ? '"Inter", sans-serif' : 'sans-serif',
        }}
      >
        {/* shared-schedule-view.tsx header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            height: HEADER_H,
            paddingLeft: PAD + 4,
            gap: 10,
            background: CARD,
            borderBottom: `1px solid ${BORDER_50}`,
          }}
        >
          <svg width={40} height={40} viewBox="0 0 48 48" fill="none">
            <path d="M24 41 V20" stroke={CARDINAL} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M24 30 C15 30 9 24 9 15 C18 15 24 21 24 30 Z" fill={CARDINAL} />
            <path d="M24 24 C33 24 39 18 39 9 C30 9 24 15 24 24 Z" fill={CARDINAL} />
          </svg>
          <span style={{ fontFamily: serif ? '"Instrument Serif", serif' : 'serif', fontSize: 36, letterSpacing: -0.5 }}>
            Stanford Root
          </span>
        </div>

        {/* calendar-view.tsx card */}
        <div style={{ display: 'flex', padding: PAD }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: CARD_W,
              borderRadius: 14,
              border: `1px solid ${BORDER}`,
              background: CARD,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: TERM_H,
                borderBottom: `1px solid ${BORDER}`,
                fontSize: 23,
                fontWeight: 600,
              }}
            >
              {term}
            </div>

            <div style={{ display: 'flex', height: DAYS_H, borderBottom: `1px solid ${BORDER}` }}>
              <div style={{ display: 'flex', width: RAIL_W, borderRight: `1px solid ${BORDER}` }} />
              {week.columns.map((d, i) => (
                <div
                  key={d.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: colW,
                    borderRight: i < week.columns.length - 1 ? `1px solid ${BORDER}` : 'none',
                    fontSize: 17,
                    fontWeight: 600,
                    color: MUTED,
                  }}
                >
                  {d.label}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', position: 'relative', width: GRID_W, height: GRID_H }}>
              {week.columns.map((d, i) => (
                <div
                  key={d.key}
                  style={{
                    position: 'absolute',
                    left: RAIL_W + i * colW,
                    top: 0,
                    width: colW,
                    height: GRID_H,
                    background: COLUMN_BG,
                    borderLeft: `1px solid ${BORDER}`,
                  }}
                />
              ))}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: RAIL_W,
                  height: GRID_H,
                  background: over(BG, 0.5, CARD),
                }}
              />
              {hours.map((h, i) => (
                <div
                  key={h}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: Math.round(i * hourH),
                    width: GRID_W,
                    height: 1,
                    background: HOUR_LINE,
                  }}
                />
              ))}
              {hours.slice(0, -1).map((h, i) => (
                <div
                  key={h}
                  style={{
                    position: 'absolute',
                    top: Math.round(i * hourH) + 5,
                    left: 0,
                    width: RAIL_W - 10,
                    display: 'flex',
                    justifyContent: 'flex-end',
                    fontSize: 14,
                    color: MUTED,
                  }}
                >
                  {hourLabel(h)}
                </div>
              ))}
              {week.blocks.map(b => {
                const swatch = SWATCH[b.color]
                const slot = colW / b.colCount
                const top = y(b.start)
                const height = Math.max(y(b.end) - top, 24)
                // Side by side with an overlapping class, or a short class on a long
                // day: tighter type, and the room only when it fits under the code.
                const narrow = slot < 120
                return (
                  <div
                    key={`${b.courseId}-${b.day}-${b.start}`}
                    style={{
                      position: 'absolute',
                      left: RAIL_W + (dayIndex.get(b.day) ?? 0) * colW + b.colIndex * slot + 4,
                      top,
                      width: slot - 8,
                      height,
                      display: 'flex',
                      flexDirection: 'column',
                      padding: narrow ? '2px 5px' : '2px 9px',
                      borderRadius: 7,
                      border: `1.5px solid ${over(swatch.base, 0.4, COLUMN_BG)}`,
                      background: over(swatch.base, 0.15, COLUMN_BG),
                      color: swatch.text,
                      overflow: 'hidden',
                    }}
                  >
                    <span style={{ flexShrink: 0, fontSize: narrow ? 15 : 17, fontWeight: 600, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {b.code}
                    </span>
                    {height >= 38 ? (
                      <span style={{ flexShrink: 0, fontSize: narrow ? 12.5 : 13.5, lineHeight: 1.05, opacity: 0.8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {b.location || 'TBA'}
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        ...(serif ? [{ name: 'Instrument Serif', data: serif, weight: 400 as const, style: 'normal' as const }] : []),
        ...(sans ? [{ name: 'Inter', data: sans, weight: 400 as const, style: 'normal' as const }] : []),
        ...(sansSemi ? [{ name: 'Inter', data: sansSemi, weight: 600 as const, style: 'normal' as const }] : []),
      ],
      ...init,
    },
  )
}
