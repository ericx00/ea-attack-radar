import type { FetchLike } from '@/lib/radar'

/** Fourteen days of hourly points: a steady baseline, a quiet first week, one burst. */
export function series(opts: { base?: number; secondWeek?: number; burstAt?: number; burst?: number } = {}) {
  const start = Date.UTC(2026, 11, 3, 0)
  const timestamps: string[] = []
  const values: string[] = []
  for (let i = 0; i < 336; i++) {
    timestamps.push(new Date(start + i * 3600_000).toISOString().replace('.000', ''))
    let v = (i < 168 ? (opts.base ?? 10) : (opts.secondWeek ?? opts.base ?? 10)) + (i % 5) * 0.4
    if (opts.burstAt !== undefined && i === opts.burstAt) v = opts.burst ?? 80
    values.push(v.toFixed(3))
  }
  return { timestamps, values }
}

type Handler = (url: URL) => unknown

/** A fake Radar API. Each handler returns the `result` object, or throws to make that call fail. */
export function fakeRadar(handlers: Record<string, Handler>, calls: string[] = []): FetchLike {
  return async (input) => {
    const url = new URL(input)
    calls.push(url.pathname + url.search)
    const key = Object.keys(handlers).find((k) => url.pathname.endsWith(k))
    if (!key) return new Response(JSON.stringify({ success: false, errors: [{ message: 'not found' }] }), { status: 404 })
    try {
      const result = handlers[key]!(url)
      return new Response(JSON.stringify({ success: true, result, result_info: { total_count: (result as { _total?: number })._total } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    } catch {
      return new Response(JSON.stringify({ success: false, errors: [{ message: 'boom' }] }), { status: 500 })
    }
  }
}
