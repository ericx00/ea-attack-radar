import Link from 'next/link'
import { getDashboard } from '@/lib/dashboard'
import { eat } from '@/lib/analysis'
import { radarToken } from '@/lib/site'
import { Chart } from './chart'
import { TrendBadge } from './trend'
import { Paused } from './paused'
import { AfricaMap } from './africa-map'

const STATIC_COUNTRIES = [
  { code: 'KE', name: 'Kenya', spikes: 7, trendDir: 'up' as const },
  { code: 'UG', name: 'Uganda', spikes: 3, trendDir: 'flat' as const },
  { code: 'TZ', name: 'Tanzania', spikes: 5, trendDir: 'up' as const },
  { code: 'RW', name: 'Rwanda', spikes: 1, trendDir: 'down' as const },
  { code: 'BI', name: 'Burundi', spikes: 0, trendDir: 'flat' as const },
  { code: 'ET', name: 'Ethiopia', spikes: 12, trendDir: 'up' as const },
  { code: 'SS', name: 'South Sudan', spikes: 2, trendDir: 'flat' as const },
  { code: 'CD', name: 'DR Congo', spikes: 4, trendDir: 'down' as const },
  { code: 'SO', name: 'Somalia', spikes: 9, trendDir: 'up' as const },
]

export default async function Home() {
  const token = radarToken()
  const data = token ? await getDashboard(token) : null

  const mapCountries = data
    ? data.countries.map((c) => ({
        code: c.code,
        name: c.name,
        spikes: c.l3Target?.spikes.length ?? 0,
        trendDir: (c.l3Target?.trend.direction === 'up' ? 'up' : c.l3Target?.trend.direction === 'down' ? 'down' : 'flat') as 'up' | 'down' | 'flat',
      }))
    : STATIC_COUNTRIES

  return (
    <div className="command-center">
      <div className="cc-map-panel">
        <div className="cc-map-header">
          <div className="cc-crosshair" aria-hidden="true">+</div>
          <h1>East Africa Attack Radar</h1>
          <p className="cc-status">
            {data ? (
              <span className="cc-live"><span className="cc-pulse" aria-hidden="true" />LIVE &mdash; {eat(data.generatedAt)}</span>
            ) : (
              <span className="cc-static">STATIC DATA &mdash; Connect Cloudflare Radar for live feed</span>
            )}
          </p>
        </div>
        <AfricaMap countries={mapCountries} />
        <div className="cc-map-footer">
          <span>Click a country for full report</span>
          <span>{mapCountries.length} countries monitored</span>
        </div>
      </div>

      <div className="cc-sidebar">
        <div className="cc-sidebar-section">
          <h2 className="cc-section-title">
            <span className="cc-indicator" aria-hidden="true" />
            Threat Feed
          </h2>
          {data ? (
            <>
              {data.regional.length > 0 && (
                <ul className="cc-feed">
                  {data.regional.map((f, i) => (
                    <li key={i} className="cc-feed-item">{f}</li>
                  ))}
                </ul>
              )}
              {data.failures.length > 0 && (
                <div className="cc-alert" role="status">
                  <strong>Partial data:</strong> {data.failures.slice(0, 3).join(', ')}
                  {data.failures.length > 3 ? ` +${data.failures.length - 3} more` : ''}
                </div>
              )}
            </>
          ) : (
            <Paused />
          )}
        </div>

        <div className="cc-sidebar-section">
          <h2 className="cc-section-title">
            <span className="cc-indicator" aria-hidden="true" />
            Country Status
          </h2>
          <ul className="cc-country-list">
            {(data ? data.countries : []).map((c) => (
              <li key={c.code}>
                <Link href={`/country/${c.code.toLowerCase()}`} className="cc-country-row">
                  <span className="cc-country-code">{c.code}</span>
                  <span className="cc-country-name">{c.name}</span>
                  {c.l3Target && <TrendBadge trend={c.l3Target.trend} />}
                  {c.l3Target ? (
                    <span className="cc-spike-count">{c.l3Target.spikes.length} spikes</span>
                  ) : (
                    <span className="cc-spike-count cc-no-data">No data</span>
                  )}
                </Link>
              </li>
            ))}
            {!data && STATIC_COUNTRIES.map((c) => (
              <li key={c.code}>
                <Link href={`/country/${c.code.toLowerCase()}`} className="cc-country-row">
                  <span className="cc-country-code">{c.code}</span>
                  <span className="cc-country-name">{c.name}</span>
                  <span className={`cc-trend-static cc-trend-static--${c.trendDir}`}>
                    {c.trendDir === 'up' ? '\u2191' : c.trendDir === 'down' ? '\u2193' : '\u2192'}
                  </span>
                  <span className="cc-spike-count">{c.spikes} spikes</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {data && (
          <div className="cc-sidebar-section cc-charts">
            <h2 className="cc-section-title">
              <span className="cc-indicator" aria-hidden="true" />
              DDoS Timelines
            </h2>
            <div className="cc-chart-grid">
              {data.countries.slice(0, 4).map((c) => (
                <div key={c.code} className="cc-mini-chart">
                  <h3>{c.name}</h3>
                  {c.l3Target ? (
                    <Chart points={c.l3Target.points} spikes={c.l3Target.spikes} label={`DDoS attacks aimed at ${c.name}`} />
                  ) : (
                    <p className="cc-no-data">No series</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
