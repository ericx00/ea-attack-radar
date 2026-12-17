import { series } from './fixtures'

function multiSeries(url: URL, pick: (code: string) => ReturnType<typeof series>) {
  const names = url.searchParams.getAll('name')
  return Object.fromEntries(names.map((n) => [n, pick(n)]))
}

export const mockHandlers: Record<string, (u: URL) => unknown> = {
  '/attacks/layer3/timeseries': (u: URL) =>
    multiSeries(u, (c) => (c === 'KE' ? series({ base: 10, secondWeek: 20, burstAt: 300, burst: 300 }) : series())),
  '/attacks/layer7/timeseries': (u: URL) => multiSeries(u, () => series({ base: 10, secondWeek: 7 })),
  '/attacks/layer7/top/locations/target': () => ({
    top_0: [
      { rank: 1, targetCountryAlpha2: 'US', targetCountryName: 'United States', value: '20.1' },
      { rank: 37, targetCountryAlpha2: 'KE', targetCountryName: 'Kenya', value: '0.41' },
    ],
  }),
  '/attacks/layer7/top/locations/origin': (u: URL) => ({
    top_0: [
      { rank: 1, originCountryAlpha2: 'US', originCountryName: 'United States', value: '31.2' },
      { rank: 2, originCountryAlpha2: 'DE', originCountryName: 'Germany', value: '12' },
      { rank: 3, originCountryAlpha2: u.searchParams.get('location')!, originCountryName: 'Self', value: '9.4' },
    ],
  }),
  '/annotations/outages': (u: URL) =>
    u.searchParams.get('location') === 'KE'
      ? {
          _total: 2,
          annotations: [
            {
              id: 'o1',
              startDate: '2026-12-03T07:00:00Z',
              endDate: null,
              scope: 'Nationwide',
              outage: { outageCause: 'CABLE_CUT', outageType: 'NATIONWIDE' },
            },
          ],
        }
      : { _total: 0, annotations: [] },
  '/bgp/hijacks/events': (u: URL) =>
    u.searchParams.get('involvedCountry') === 'KE'
      ? {
          _total: 3,
          asn_info: [{ asn: 33771, country_code: 'KE', org_name: 'Safaricom' }],
          events: [
            {
              id: 9,
              confidence_score: 8,
              hijacker_asn: 64500,
              hijacker_country: 'XX',
              victim_asns: [33771],
              prefixes: ['192.0.2.0/24'],
              min_hijack_ts: '2026-12-15T10:00:00Z',
            },
          ],
        }
      : { _total: 0, events: [], asn_info: [] },
  '/bgp/leaks/events': () => ({ _total: 0, events: [], asn_info: [] }),
}
