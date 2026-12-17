/**
 * A small, dependency-free client for the Cloudflare Radar API.
 * Docs: https://developers.cloudflare.com/radar/ (token permission: Account > Radar > Read).
 */
export type FetchLike = (input: string, init?: RequestInit & { next?: { revalidate?: number } }) => Promise<Response>

export const RADAR_BASE = 'https://api.cloudflare.com/client/v4/radar'

/** For local layout checks against a mock server only; anything but a loopback address is ignored. */
function base(): string {
  const local = process.env.RADAR_API_BASE
  return local && /^http:\/\/127\.0\.0\.1:\d+\/client\/v4\/radar$/.test(local) ? local : RADAR_BASE
}

/** Radar answers change slowly, so one hour of caching keeps us far inside the API's rate limits. */
export const REVALIDATE_SECONDS = 3600

export class RadarError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'RadarError'
  }
}

/** Query pairs, not an object, because Radar compares series by repeating parameters (name=KE&location=KE&name=UG...). */
export type Query = Array<[string, string | number]>

export function buildUrl(path: string, query: Query): string {
  if (!/^\/[a-z0-9_/]+$/.test(path)) throw new Error(`Bad Radar path: ${path}`)
  const params = new URLSearchParams()
  for (const [k, v] of query) params.append(k, String(v))
  if (!params.has('format')) params.append('format', 'json')
  return `${base()}${path}?${params.toString()}`
}

export async function radarGet<T>(path: string, query: Query, token: string, fetcher: FetchLike = fetch): Promise<T> {
  return (await radarGetFull<T>(path, query, token, fetcher)).result
}

/** Same as radarGet, plus the paging block Radar puts beside the result (used for event totals). */
export async function radarGetFull<T>(
  path: string,
  query: Query,
  token: string,
  fetcher: FetchLike = fetch,
): Promise<{ result: T; totalCount: number | null }> {
  const res = await fetcher(buildUrl(path, query), {
    headers: { authorization: `Bearer ${token}`, accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
    next: { revalidate: REVALIDATE_SECONDS },
  })
  type Body = {
    success?: boolean
    result?: T
    errors?: Array<{ message?: string }>
    result_info?: { total_count?: number }
  }
  const body = (await res.json().catch(() => null)) as Body | null
  if (!res.ok || !body || body.success === false || body.result === undefined) {
    // Never echo the token; Radar's own error text is safe to keep for the logs.
    const detail = body?.errors?.map((e) => e.message).filter(Boolean).join('; ') || res.statusText || 'no detail'
    throw new RadarError(`Radar ${path} failed (${res.status}): ${detail}`, res.status)
  }
  const total = body.result_info?.total_count
  return { result: body.result, totalCount: typeof total === 'number' ? total : null }
}
