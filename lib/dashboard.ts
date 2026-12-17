import { COUNTRIES, countryName, type CountryCode } from './countries'
import {
  eatDay,
  eat,
  findSpikes,
  formatChange,
  formatMultiple,
  toPoints,
  weekOnWeek,
  type Point,
  type Spike,
  type Trend,
} from './analysis'
import { radarGet, radarGetFull, type FetchLike, type Query } from './radar'

export const WINDOW = '14d'

export type SeriesReport = { points: Point[]; trend: Trend; spikes: Spike[] }
export type Share = { code: string; name: string; share: number }
export type Outage = { id: string; start: string; end: string | null; cause: string; type: string; scope: string | null }
export type Hijack = {
  id: number
  start: string
  confidence: number
  hijacker: string
  hijackerCountry: string
  victims: string[]
  prefixes: string[]
}
export type Leak = { id: number; detected: string; leaker: string; prefixes: number; finished: boolean }
export type Events<T> = { items: T[]; total: number }

export type CountryReport = {
  code: CountryCode
  name: string
  /** Network-layer (layer 3/4) DDoS attacks aimed at the country. */
  l3Target: SeriesReport | null
  /** Application-layer attack traffic sent from networks in the country. */
  l7Source: SeriesReport | null
  /** Where application-layer attacks on the country's sites come from (share of that traffic). */
  l7Origins: Share[] | null
  /** Rank and share among all targets of application-layer attacks worldwide, or 'outside' the list. */
  globalTarget: { rank: number; share: number } | 'outside' | null
  outages: Events<Outage> | null
  hijacks: Events<Hijack> | null
  leaks: Events<Leak> | null
  findings: string[]
}

export type Dashboard = {
  generatedAt: string
  countries: CountryReport[]
  regional: string[]
  /** Parts of the API that failed, so the page can say what is missing instead of failing whole. */
  failures: string[]
}

type Serie = { timestamps?: string[]; values?: Array<string | number> }
type TopOrigin = { originCountryAlpha2: string; originCountryName: string; rank: number; value: string }
type TopTarget = { targetCountryAlpha2: string; targetCountryName: string; rank: number; value: string }
type RawOutage = {
  id: string
  startDate: string
  endDate: string | null
  scope: string | null
  outage: { outageCause: string; outageType: string } | null
}
type AsnInfo = { asn: number; country_code: string; org_name: string }
type RawHijack = {
  id: number
  confidence_score: number
  hijacker_asn: number
  hijacker_country: string
  victim_asns: number[]
  prefixes: string[]
  min_hijack_ts: string
}
type RawLeak = { id: number; detected_ts: string; leak_asn: number; prefix_count: number; finished: boolean }

const pretty = (s: string) => s.toLowerCase().replace(/_/g, ' ')

function report(points: Point[]): SeriesReport | null {
  if (points.length === 0) return null
  return { points, trend: weekOnWeek(points), spikes: findSpikes(points) }
}

async function pool<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i]!)
    }
  })
  await Promise.all(workers)
  return out
}

/**
 * One request for all nine countries (Radar labels each series with its `name`). If Radar rejects the
 * combined form, fall back to one request per country so a single quirk cannot blank the chart.
 */
async function seriesForAll(
  path: string,
  extra: Query,
  token: string,
  fetcher: FetchLike,
): Promise<Map<CountryCode, Point[]>> {
  const shared: Query = [['aggInterval', '1h'], ['normalization', 'MIN0_MAX'], ...extra]
  const out = new Map<CountryCode, Point[]>()
  try {
    const q: Query = [...shared]
    for (const c of COUNTRIES) q.push(['name', c.code], ['location', c.code], ['dateRange', WINDOW])
    const result = await radarGet<Record<string, Serie>>(path, q, token, fetcher)
    for (const c of COUNTRIES) out.set(c.code, toPoints(result[c.code]))
    if ([...out.values()].some((p) => p.length > 0)) return out
  } catch {
    // fall through to one request per country
  }
  const each = await pool(COUNTRIES, 4, async (c) => {
    try {
      const r = await radarGet<{ serie_0?: Serie }>(path, [...shared, ['location', c.code], ['dateRange', WINDOW]], token, fetcher)
      return toPoints(r.serie_0)
    } catch {
      return null
    }
  })
  COUNTRIES.forEach((c, i) => {
    const p = each[i]
    if (p) out.set(c.code, p)
  })
  if (out.size === 0) throw new Error('no series')
  return out
}

export async function buildDashboard(token: string, fetcher: FetchLike = fetch, now = new Date()): Promise<Dashboard> {
  const failures: string[] = []
  const safe = async <T>(label: string, job: () => Promise<T>): Promise<T | null> => {
    try {
      return await job()
    } catch {
      failures.push(label)
      return null
    }
  }

  const [l3, l7, globalTop] = await Promise.all([
    safe('network-layer attacks', () => seriesForAll('/attacks/layer3/timeseries', [['direction', 'TARGET']], token, fetcher)),
    safe('application-layer attack sources', () => seriesForAll('/attacks/layer7/timeseries', [], token, fetcher)),
    safe('global target ranking', () =>
      radarGet<{ top_0: TopTarget[] }>('/attacks/layer7/top/locations/target', [['dateRange', '7d'], ['limit', 100]], token, fetcher),
    ),
  ])

  const perCountry = await pool(COUNTRIES, 3, async (c) => {
    const [origins, outages, hijacks, leaks] = await Promise.all([
      safe(`attack origins for ${c.name}`, () =>
        radarGet<{ top_0: TopOrigin[] }>(
          '/attacks/layer7/top/locations/origin',
          [['location', c.code], ['dateRange', '7d'], ['limit', 5]],
          token,
          fetcher,
        ),
      ),
      safe(`outages for ${c.name}`, () =>
        radarGetFull<{ annotations: RawOutage[] }>(
          '/annotations/outages',
          [['location', c.code], ['dateRange', '90d'], ['limit', 5]],
          token,
          fetcher,
        ),
      ),
      safe(`route hijacks for ${c.name}`, () =>
        radarGetFull<{ events: RawHijack[]; asn_info?: AsnInfo[] }>(
          '/bgp/hijacks/events',
          [['involvedCountry', c.code], ['dateRange', '30d'], ['per_page', 5], ['sortBy', 'TIME'], ['sortOrder', 'DESC']],
          token,
          fetcher,
        ),
      ),
      safe(`route leaks for ${c.name}`, () =>
        radarGetFull<{ events: RawLeak[]; asn_info?: AsnInfo[] }>(
          '/bgp/leaks/events',
          [['involvedCountry', c.code], ['dateRange', '30d'], ['per_page', 5], ['sortBy', 'TIME'], ['sortOrder', 'DESC']],
          token,
          fetcher,
        ),
      ),
    ])
    return { origins, outages, hijacks, leaks }
  })

  const countries: CountryReport[] = COUNTRIES.map((c, i) => {
    const raw = perCountry[i]!
    const asName = (asn: number, info?: AsnInfo[]) => {
      const org = info?.find((a) => a.asn === asn)?.org_name
      return org ? `${org} (AS${asn})` : `AS${asn}`
    }
    const top = globalTop?.top_0.find((t) => t.targetCountryAlpha2 === c.code)
    const r: CountryReport = {
      code: c.code,
      name: c.name,
      l3Target: l3 ? report(l3.get(c.code) ?? []) : null,
      l7Source: l7 ? report(l7.get(c.code) ?? []) : null,
      l7Origins: raw.origins
        ? raw.origins.top_0.map((o) => ({ code: o.originCountryAlpha2, name: o.originCountryName, share: Number(o.value) }))
        : null,
      globalTarget: globalTop ? (top ? { rank: top.rank, share: Number(top.value) } : 'outside') : null,
      outages: raw.outages
        ? {
            total: raw.outages.totalCount ?? raw.outages.result.annotations.length,
            items: raw.outages.result.annotations.map((a) => ({
              id: a.id,
              start: a.startDate,
              end: a.endDate,
              cause: pretty(a.outage?.outageCause ?? 'unknown'),
              type: pretty(a.outage?.outageType ?? 'unknown'),
              scope: a.scope,
            })),
          }
        : null,
      hijacks: raw.hijacks
        ? {
            total: raw.hijacks.totalCount ?? raw.hijacks.result.events.length,
            items: raw.hijacks.result.events.map((e) => ({
              id: e.id,
              start: e.min_hijack_ts,
              confidence: e.confidence_score,
              hijacker: asName(e.hijacker_asn, raw.hijacks!.result.asn_info),
              hijackerCountry: e.hijacker_country,
              victims: e.victim_asns.map((a) => asName(a, raw.hijacks!.result.asn_info)),
              prefixes: e.prefixes,
            })),
          }
        : null,
      leaks: raw.leaks
        ? {
            total: raw.leaks.totalCount ?? raw.leaks.result.events.length,
            items: raw.leaks.result.events.map((e) => ({
              id: e.id,
              detected: e.detected_ts,
              leaker: asName(e.leak_asn, raw.leaks!.result.asn_info),
              prefixes: e.prefix_count,
              finished: e.finished,
            })),
          }
        : null,
      findings: [],
    }
    r.findings = findingsFor(r)
    return r
  })

  return { generatedAt: now.toISOString(), countries, regional: regionalFindings(countries), failures }
}

function adjective(name: string): string {
  const map: Record<string, string> = {
    Kenya: 'Kenyan',
    Uganda: 'Ugandan',
    Tanzania: 'Tanzanian',
    Rwanda: 'Rwandan',
    Ethiopia: 'Ethiopian',
    Burundi: 'Burundian',
    'South Sudan': 'South Sudanese',
    'DR Congo': 'Congolese',
    Somalia: 'Somali',
  }
  return map[name] ?? name
}

function listShares(shares: Share[], self: string): string {
  const parts = shares.slice(0, 3).map((s) => `${s.code === self ? `${countryName(s.code)} itself` : s.name} (${s.share.toFixed(0)}%)`)
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

/** Plain-language findings for one country, built only from numbers Radar returned. */
export function findingsFor(r: CountryReport): string[] {
  const out: string[] = []
  if (r.l3Target) {
    const t = r.l3Target.trend
    if (t.direction !== 'unknown') {
      out.push(`DDoS attacks aimed at ${r.name} this week: ${formatChange(t.change)} on the week before.`)
    }
    const s = r.l3Target.spikes[0]
    if (s) out.push(`The biggest DDoS burst peaked ${eat(s.peakAt)}, at ${formatMultiple(s.multiple)}.`)
  }
  if (r.l7Origins && r.l7Origins.length > 0) {
    out.push(`Web attacks on ${adjective(r.name)} sites came mostly from ${listShares(r.l7Origins, r.code)}.`)
  }
  if (r.globalTarget === 'outside') {
    out.push(`${r.name} was not among the 100 most targeted countries for web attacks this week.`)
  } else if (r.globalTarget) {
    out.push(
      `${r.name} ranked #${r.globalTarget.rank} worldwide as a target of web attacks this week, with ${r.globalTarget.share.toFixed(2)}% of the total.`,
    )
  }
  if (r.l7Source && r.l7Source.trend.direction !== 'unknown') {
    out.push(`Web attack traffic sent from networks in ${r.name}: ${formatChange(r.l7Source.trend.change)} on the week before.`)
  }
  if (r.outages) {
    const latest = r.outages.items[0]
    if (r.outages.total === 0 || !latest) out.push(`Cloudflare Radar logged no internet outages in ${r.name} in the last 90 days.`)
    else
      out.push(
        `${r.outages.total} internet outage${r.outages.total === 1 ? '' : 's'} in the last 90 days. The latest began ${eatDay(latest.start)}, cause: ${latest.cause}.`,
      )
  }
  if (r.hijacks && r.leaks) {
    const h = r.hijacks.total
    const l = r.leaks.total
    out.push(
      h + l === 0
        ? `No suspected route hijacks or leaks touched ${adjective(r.name)} networks in the last 30 days.`
        : `${h} suspected route hijack${h === 1 ? '' : 's'} and ${l} route leak${l === 1 ? '' : 's'} touched ${adjective(r.name)} networks in the last 30 days.`,
    )
  }
  return out
}

/** Region-wide headlines: the biggest movers, so the home page opens with what changed. */
export function regionalFindings(countries: CountryReport[]): string[] {
  const out: string[] = []
  const rising = countries
    .filter((c) => c.l3Target?.trend.direction === 'up' && c.l3Target.trend.change !== null)
    .sort((a, b) => b.l3Target!.trend.change! - a.l3Target!.trend.change!)
  const top = rising[0]
  if (top) out.push(`DDoS attacks on ${top.name} rose the most this week (${formatChange(top.l3Target!.trend.change)}).`)
  else if (countries.some((c) => c.l3Target)) out.push('No country in the region saw DDoS attacks rise by more than 15% this week.')

  const ranked = countries.filter((c) => c.globalTarget && c.globalTarget !== 'outside') as Array<
    CountryReport & { globalTarget: { rank: number; share: number } }
  >
  const most = ranked.sort((a, b) => a.globalTarget.rank - b.globalTarget.rank)[0]
  if (most) out.push(`${most.name} is the region's most targeted country for web attacks (#${most.globalTarget.rank} worldwide).`)

  const outageTotal = countries.reduce((s, c) => s + (c.outages?.total ?? 0), 0)
  if (countries.some((c) => c.outages)) {
    const worst = [...countries].sort((a, b) => (b.outages?.total ?? 0) - (a.outages?.total ?? 0))[0]
    out.push(
      outageTotal === 0
        ? 'No internet outages were recorded in the region in the last 90 days.'
        : `${outageTotal} internet outages across the region in the last 90 days, the most in ${worst!.name} (${worst!.outages!.total}).`,
    )
  }
  const bgp = countries.reduce((s, c) => s + (c.hijacks?.total ?? 0) + (c.leaks?.total ?? 0), 0)
  if (countries.some((c) => c.hijacks)) out.push(`${bgp} suspected route hijacks and leaks involved the region's networks in the last 30 days.`)
  return out
}

let cached: { at: number; data: Dashboard } | null = null
let inflight: Promise<Dashboard> | null = null
const TTL_MS = 30 * 60 * 1000

/** Per-instance cache on top of the fetch cache, so a busy page never multiplies API calls. */
export async function getDashboard(token: string): Promise<Dashboard> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data
  inflight ??= buildDashboard(token)
    .then((data) => {
      // A run where everything failed is not worth keeping: try again on the next visit.
      if (data.failures.length < 3 + COUNTRIES.length * 4) cached = { at: Date.now(), data }
      return data
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}
