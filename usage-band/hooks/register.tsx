import { atom, read, update } from 'claude-code'
import type { Elements, Register, RenderSurface, SessionCost, SessionContextUsage, SessionRateLimit } from 'claude-code'

import type { Usage } from '../types'

const usage = atom({ plugin: 'usage-band', key: 'usage' } as const, null)
// Now, ticked once a minute, so "today" in the reset times stays right.
const now = atom({ plugin: 'usage-band', key: 'now' } as const, 0)
// The message box's width in cells, from the band above it; 0 until measured.
const boxColumns = atom({ plugin: 'usage-band', key: 'boxColumns' } as const, 0)

const LABELS: Record<string, string> = { five_hour: '5h:', seven_day: 'Week:', spend_limit: 'Spend:' }

// One figure: a label, a percent (absent for the cost) and a dim detail.
type Part = { key: string; label: string; percent: number | null; detail: string }

function toUsage(context: SessionContextUsage, rateLimits: SessionRateLimit[], cost?: SessionCost): Usage {
  return {
    contextPercent: context.percent ?? null,
    contextTokens: context.tokens ?? null,
    contextWindow: context.window,
    limits: rateLimits.map(r => {
      const at = r.resetsAt === undefined ? NaN : Date.parse(r.resetsAt)

      return { kind: r.kind, percentUsed: r.percentUsed, resetsAt: Number.isNaN(at) ? null : at }
    }),
    usd: cost?.usd ?? null,
  }
}

// 184000 as "184k", 1000000 as "1M".
const k = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : `${Math.round(n / 1000)}k`)

const SGT_OFFSET = 8 * 3600_000 // Asia/Singapore, UTC+8 all year
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// "3:40pm" when the reset is today in Singapore, else "Fri 3:40pm".
function resetTime(at: number, t: number): string {
  const d = new Date(at + SGT_OFFSET)
  const today = new Date(t + SGT_OFFSET)
  const h = d.getUTCHours()
  const m = String(d.getUTCMinutes()).padStart(2, '0')
  const clock = `${h % 12 === 0 ? 12 : h % 12}:${m}${h < 12 ? 'am' : 'pm'}`
  const isToday = d.toISOString().slice(0, 10) === today.toISOString().slice(0, 10)

  return isToday ? clock : `${DAYS[d.getUTCDay()]} ${clock}`
}

function toParts(u: Usage, t: number): Part[] {
  const parts: Part[] = u.limits.map(l => ({
    key: l.kind,
    label: LABELS[l.kind] ?? `${l.kind}:`,
    percent: l.percentUsed,
    detail: l.resetsAt === null ? '' : `↻${resetTime(l.resetsAt, t)}`,
  }))

  if (u.contextPercent !== null) {
    const detail = u.contextTokens == null ? '' : `${k(u.contextTokens)}/${k(u.contextWindow)}`
    parts.push({ key: 'context', label: 'Context:', percent: u.contextPercent, detail })
  }
  if (u.usd !== null) {
    parts.push({ key: 'cost', label: 'Cost:', percent: null, detail: `~$${u.usd.toFixed(2)}` })
  }

  return parts
}

// Character cells between two figures, and between a figure's own pieces.
// The percent's color below 70%: a Windows-style blue that reads on light and dark.
const BLUE = '#2b7cd3'

const GAP = 2
// Cells from the message box's left edge to where its text starts.
const INSET = 2

function partWidth(p: Part): number {
  const pieces = [p.label, p.percent === null ? '' : `${Math.round(p.percent)}%`, p.detail].filter(x => x !== '')

  return pieces.reduce((n, x) => n + x.length, 0) + (pieces.length - 1)
}

function lineWidth(parts: Part[]): number {
  return parts.reduce((n, p, i) => n + partWidth(p) + (i > 0 ? GAP : 0), 0)
}

// Each figure, all faded: its label in dim grey-black, its percent bold in blue,
// yellow from 70% and red from 90%, and its detail in the faintest grey.
function Line({ Box, Text, parts }: { Box: Elements[RenderSurface]['Box']; Text: Elements[RenderSurface]['Text']; parts: Part[] }) {
  return (
    <Box flexDirection="row" gap={GAP}>
      {parts.map(p => {
        const tone = p.percent === null ? BLUE : p.percent >= 90 ? 'error' : p.percent >= 70 ? 'warning' : BLUE

        return (
          <Box key={p.key} flexDirection="row" gap={1}>
            <Text size="caption" weight="semibold" color="text" dimColor>{p.label}</Text>
            {p.percent === null ? null : (
              <Text size="caption" bold tabular color={tone} dimColor>{Math.round(p.percent)}%</Text>
            )}
            {p.detail === '' ? null : <Text size="caption" tabular color="subtle">{p.detail}</Text>}
          </Box>
        )
      })}
    </Box>
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const u = await $.session.usage()
    await update($, usage, () => toUsage(u.context, u.rateLimits, u.cost))
    const t = await $.clock.now()
    await update($, now, () => t)
    $.clock.every(60_000, () => {
      void $.clock.now().then(t2 => update($, now, () => t2))
    })

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, usage, () => toUsage(e.context, e.rateLimits, e.cost))
    const t = await $.clock.now()
    await update($, now, () => t)

    return next(e)
  })

  // Desktop and terminal: a cell of width 0 beside the prompt, holding one line that
  // floats just above the message box, left-aligned, with no band card behind it.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const u = await read($, usage)

    if (u === null || e.props.floatRows < 1) {
      return next(e)
    }

    const parts = toParts(u, await read($, now))

    // The message box's width, as the band above it last measured it; before that, an
    // estimate from the pane's width. Never wider than the room the line may float in.
    const measured = await read($, boxColumns)
    const box = Math.min(measured > 0 ? measured : e.props.floatColumns - 4, e.props.floatColumns)
    // The line spans the box less INSET cells at each end, as its text does.
    const room = box - 2 * INSET

    // Drop figures from the end until the line fits.
    while (parts.length > 0 && lineWidth(parts) > room) {
      parts.pop()
    }
    if (parts.length === 0) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box width={0} height={0}>
        {/* The cell stands at the message box's right edge: span from INSET cells inside its
            left edge to INSET cells inside its right edge, half a row clear of its top. */}
        <Box position="absolute" anchor="above" bottom={0.5} left={-(box - INSET)} right={INSET} overflow="hidden">
          <Line Box={Box} Text={Text} parts={parts} />
        </Box>
      </Box>
    )
  })

  // The band above the prompt is as wide as the message box, less the engine's five
  // cells at its right end: keep that width for the floating line. On mobile, which has
  // no room beside the prompt, the line goes in this band instead.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const width = e.props.bodyColumns + 5

    if (width !== (await read($, boxColumns))) {
      await update($, boxColumns, () => width)
    }
    if (e.surface !== 'mobile' || e.props.hasSurvey) {
      return next(e)
    }

    const u = await read($, usage)

    if (u === null) {
      return next(e)
    }

    const parts = toParts(u, await read($, now))

    if (parts.length === 0) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box justifyContent="flex-end">
        <Line Box={Box} Text={Text} parts={parts} />
      </Box>
    )
  })
}
