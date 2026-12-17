/**
 * The original part of this project: turning Radar's normalised time series into findings a person can act on.
 * Everything here is pure and unit tested.
 */

export type Point = { t: string; v: number }

export type Spike = {
  /** Start and end of the run of unusual hours. */
  start: string
  end: string
  /** The hour with the highest value. */
  peakAt: string
  /** Peak divided by the series median. Infinity when the median is zero. */
  multiple: number
}

export type Trend = {
  /** Mean of the latest half divided by the mean of the earlier half, minus one. Null when the earlier half is all zero. */
  change: number | null
  direction: 'up' | 'down' | 'flat' | 'unknown'
}

/** Radar sends values as strings and timestamps as a parallel array. */
export function toPoints(series: { timestamps?: string[]; values?: Array<string | number> } | undefined | null): Point[] {
  if (!series?.timestamps || !series.values) return []
  const out: Point[] = []
  const n = Math.min(series.timestamps.length, series.values.length)
  for (let i = 0; i < n; i++) {
    const v = Number(series.values[i])
    const t = series.timestamps[i]
    if (t && Number.isFinite(v)) out.push({ t, v })
  }
  return out
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2
}

/** Median absolute deviation, scaled so it estimates the standard deviation of normal data. */
export function mad(values: number[]): number {
  const m = median(values)
  return 1.4826 * median(values.map((v) => Math.abs(v - m)))
}

/**
 * Finds hours that stand far above a robust baseline. A point is unusual when it is at least `minZ` robust
 * standard deviations above the median and at least `minMultiple` times the median. Neighbouring unusual
 * hours are merged into one spike. Median and MAD are used instead of mean and standard deviation because
 * attack traffic is bursty: one huge attack would otherwise inflate the baseline and hide the next one.
 */
export function findSpikes(points: Point[], opts: { minZ?: number; minMultiple?: number; max?: number } = {}): Spike[] {
  const minZ = opts.minZ ?? 6
  const minMultiple = opts.minMultiple ?? 3
  if (points.length < 12) return []
  const values = points.map((p) => p.v)
  const m = median(values)
  const spread = mad(values)
  const peak = Math.max(...values)
  if (peak <= 0) return []

  const unusual = points.map(({ v }) => {
    if (m === 0 && spread === 0) return v >= peak * 0.5 // a mostly silent series: only the big bursts count
    const z = (v - m) / (spread || m * 0.1 || 1)
    return z >= minZ && v >= m * minMultiple
  })

  const spikes: Spike[] = []
  let i = 0
  while (i < points.length) {
    if (!unusual[i]) {
      i++
      continue
    }
    let j = i
    let best = i
    while (j + 1 < points.length && unusual[j + 1]) {
      j++
      if (points[j]!.v > points[best]!.v) best = j
    }
    spikes.push({
      start: points[i]!.t,
      end: points[j]!.t,
      peakAt: points[best]!.t,
      multiple: m > 0 ? points[best]!.v / m : Number.POSITIVE_INFINITY,
    })
    i = j + 1
  }
  return spikes.sort((a, b) => b.multiple - a.multiple).slice(0, opts.max ?? 3)
}

/** Compares the latest half of a series with the half before it (for a 14-day series: this week against last week). */
export function weekOnWeek(points: Point[], threshold = 0.15): Trend {
  if (points.length < 4) return { change: null, direction: 'unknown' }
  const half = Math.floor(points.length / 2)
  const mean = (ps: Point[]) => ps.reduce((s, p) => s + p.v, 0) / ps.length
  const before = mean(points.slice(points.length - 2 * half, points.length - half))
  const after = mean(points.slice(points.length - half))
  if (before === 0) return { change: null, direction: after > 0 ? 'up' : 'unknown' }
  const change = after / before - 1
  const direction = change > threshold ? 'up' : change < -threshold ? 'down' : 'flat'
  return { change, direction }
}

export function formatChange(change: number | null): string {
  if (change === null) return 'no baseline'
  const pct = Math.round(change * 100)
  if (pct === 0) return 'no change'
  return `${pct > 0 ? 'up' : 'down'} ${Math.abs(pct)}%`
}

export function formatMultiple(multiple: number): string {
  if (!Number.isFinite(multiple)) return 'from a near-silent baseline'
  return `${multiple >= 10 ? Math.round(multiple) : multiple.toFixed(1)} times the usual level`
}

const NAIROBI = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const NAIROBI_DAY = new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', year: 'numeric' })

/** Times are shown in East Africa Time (UTC+3), which every country here except Burundi, DR Congo and Rwanda uses. */
export function eat(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : `${NAIROBI.format(d)} EAT`
}

export function eatDay(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : NAIROBI_DAY.format(d)
}

/** Points for an SVG polyline in a width x height box, lowest value at the bottom. */
export function sparklinePath(points: Point[], width: number, height: number, pad = 2): string {
  if (points.length < 2) return ''
  const max = Math.max(...points.map((p) => p.v))
  const min = Math.min(0, ...points.map((p) => p.v))
  const span = max - min || 1
  const step = (width - pad * 2) / (points.length - 1)
  return points
    .map((p, i) => {
      const x = pad + i * step
      const y = pad + (height - pad * 2) * (1 - (p.v - min) / span)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}
