import { describe, expect, it } from 'vitest'
import { buildDashboard, findingsFor } from '@/lib/dashboard'
import { buildUrl, radarGet, RadarError } from '@/lib/radar'
import { COUNTRIES } from '@/lib/countries'
import { fakeRadar, series } from './fixtures'
import { mockHandlers } from './mock-handlers'

const happyHandlers = () => ({ ...mockHandlers })

const NOW = new Date('2026-12-17T12:00:00Z')

describe('buildUrl', () => {
  it('keeps repeated parameters for multi-series requests and adds json format', () => {
    const url = new URL(buildUrl('/attacks/layer3/timeseries', [['name', 'KE'], ['location', 'KE'], ['name', 'UG']]))
    expect(url.searchParams.getAll('name')).toEqual(['KE', 'UG'])
    expect(url.searchParams.get('format')).toBe('json')
  })
  it('refuses paths that could escape the Radar API', () => {
    expect(() => buildUrl('/../user/tokens', [])).toThrow()
    expect(() => buildUrl('https://evil.example', [])).toThrow()
  })
})

describe('radarGet', () => {
  it('sends the token as a bearer header and never puts it in the error', async () => {
    let seen = ''
    const fetcher = async (_u: string, init?: RequestInit) => {
      seen = new Headers(init?.headers).get('authorization') ?? ''
      return new Response(JSON.stringify({ success: false, errors: [{ message: 'Authentication error' }] }), { status: 403 })
    }
    const err = (await radarGet('/attacks/layer3/timeseries', [], 'secret-token-123', fetcher).catch((e: unknown) => e)) as RadarError
    expect(seen).toBe('Bearer secret-token-123')
    expect(err).toBeInstanceOf(RadarError)
    expect(String(err.message)).not.toContain('secret-token-123')
    expect(err.status).toBe(403)
  })
})

describe('buildDashboard', () => {
  it('builds every country, using one request per chart for all nine countries', async () => {
    const calls: string[] = []
    const d = await buildDashboard('t', fakeRadar(happyHandlers(), calls), NOW)
    expect(d.failures).toEqual([])
    expect(d.countries.map((c) => c.code)).toEqual(COUNTRIES.map((c) => c.code))
    expect(calls.filter((c) => c.startsWith('/client/v4/radar/attacks/layer3/timeseries'))).toHaveLength(1)
    expect(calls.filter((c) => c.includes('direction=TARGET'))).toHaveLength(1)
    // 3 regional calls + 4 per country
    expect(calls).toHaveLength(3 + COUNTRIES.length * 4)

    const ke = d.countries.find((c) => c.code === 'KE')!
    expect(ke.l3Target!.trend.direction).toBe('up')
    expect(ke.l3Target!.spikes).toHaveLength(1)
    expect(ke.globalTarget).toEqual({ rank: 37, share: 0.41 })
    expect(d.countries.find((c) => c.code === 'UG')!.globalTarget).toBe('outside')
    expect(ke.outages!.total).toBe(2)
    expect(ke.outages!.items[0]!.cause).toBe('cable cut')
    expect(ke.hijacks!.items[0]!.victims).toEqual(['Safaricom (AS33771)'])
    expect(ke.l7Source!.trend.direction).toBe('down')
  })

  it('writes findings only from the numbers it has', async () => {
    const d = await buildDashboard('t', fakeRadar(happyHandlers()), NOW)
    const ke = d.countries.find((c) => c.code === 'KE')!
    const text = ke.findings.join('\n')
    expect(text).toContain('DDoS attacks aimed at Kenya this week: up 108% on the week before.')
    expect(text).toMatch(/The biggest DDoS burst peaked .* EAT, at \d+ times the usual level\./)
    expect(text).toContain('Web attacks on Kenyan sites came mostly from United States (31%), Germany (12%) and Kenya itself (9%).')
    expect(text).toContain('Kenya ranked #37 worldwide as a target of web attacks this week, with 0.41% of the total.')
    expect(text).toContain('2 internet outages in the last 90 days. The latest began 3 Dec 2026, cause: cable cut.')
    expect(text).toContain('3 suspected route hijacks and 0 route leaks touched Kenyan networks in the last 30 days.')
    expect(d.regional[0]).toBe('DDoS attacks on Kenya rose the most this week (up 108%).')
    expect(d.regional).toContain('Kenya is the region\'s most targeted country for web attacks (#37 worldwide).')
  })

  it('falls back to one request per country when the combined request is rejected', async () => {
    const h = happyHandlers()
    const calls: string[] = []
    const d = await buildDashboard(
      't',
      fakeRadar(
        {
          ...h,
          '/attacks/layer3/timeseries': (u) => {
            if (u.searchParams.getAll('name').length > 1) throw new Error('rejected')
            return { serie_0: series() }
          },
        },
        calls,
      ),
      NOW,
    )
    expect(d.failures).toEqual([])
    expect(d.countries.every((c) => c.l3Target && c.l3Target.points.length === 336)).toBe(true)
    expect(calls.filter((c) => c.includes('layer3'))).toHaveLength(1 + COUNTRIES.length)
  })

  it('keeps going when parts of the API fail, and names what is missing', async () => {
    const h = happyHandlers()
    const d = await buildDashboard(
      't',
      fakeRadar({
        ...h,
        '/attacks/layer7/top/locations/target': () => {
          throw new Error('down')
        },
        '/bgp/leaks/events': (u) => {
          if (u.searchParams.get('involvedCountry') === 'SO') throw new Error('down')
          return { _total: 0, events: [] }
        },
      }),
      NOW,
    )
    expect(d.failures).toEqual(['global target ranking', 'route leaks for Somalia'])
    const so = d.countries.find((c) => c.code === 'SO')!
    expect(so.leaks).toBeNull()
    expect(so.globalTarget).toBeNull()
    // Without leak data, it does not claim there were no BGP events.
    expect(so.findings.join(' ')).not.toMatch(/route hijacks? and/)
  })

  it('says plainly when nothing happened', () => {
    const quiet = findingsFor({
      code: 'RW',
      name: 'Rwanda',
      l3Target: null,
      l7Source: null,
      l7Origins: [],
      globalTarget: 'outside',
      outages: { total: 0, items: [] },
      hijacks: { total: 0, items: [] },
      leaks: { total: 0, items: [] },
      findings: [],
    })
    expect(quiet).toEqual([
      'Rwanda was not among the 100 most targeted countries for web attacks this week.',
      'Cloudflare Radar logged no internet outages in Rwanda in the last 90 days.',
      'No suspected route hijacks or leaks touched Rwandan networks in the last 30 days.',
    ])
  })
})
