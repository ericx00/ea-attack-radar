import Link from 'next/link'
import { getDashboard } from '@/lib/dashboard'
import { eat } from '@/lib/analysis'
import { radarToken } from '@/lib/site'
import { Chart } from './chart'
import { TrendBadge } from './trend'
import { Paused } from './paused'
import { AfricaMap } from './africa-map'

export default async function Home() {
  const token = radarToken()
  const data = token ? await getDashboard(token) : null

  return (
    <>
      <section className="section hero">
        <div>
          <ul className="eyebrow" aria-label="Highlights">
            <li>9 countries</li>
            <li>Updated hourly</li>
            <li>Free and open source</li>
          </ul>
          <h1>Who is attacking East Africa&rsquo;s internet this week?</h1>
          <p className="lead">
            DDoS and web attack trends, internet outages and route hijacks for Kenya, Uganda, Tanzania, Rwanda, Ethiopia and
            their neighbours. Built on Cloudflare Radar, with automatic spike detection and findings written in plain
            language.
          </p>
        </div>
        {data && (
          <AfricaMap
            countries={data.countries.map((c) => ({
              code: c.code,
              name: c.name,
              spikes: c.l3Target?.spikes.length ?? 0,
              trendDir: (c.l3Target?.trend.direction === 'up' ? 'up' : c.l3Target?.trend.direction === 'down' ? 'down' : 'flat') as 'up' | 'down' | 'flat',
            }))}
          />
        )}
      </section>

      {!data ? (
        <section className="section" aria-labelledby="region">
          <h2 id="region">This week in the region</h2>
          <Paused />
        </section>
      ) : (
        <>
          <section className="section" aria-labelledby="region">
            <div className="section-head">
              <h2 id="region">This week in the region</h2>
              <p>{`Data read ${eat(data.generatedAt)}. Radar refreshes most series every hour.`}</p>
            </div>
            {data.failures.length > 0 && (
              <div className="notice" role="status">
                <p>
                  <strong>Some data did not load:</strong> {data.failures.slice(0, 4).join(', ')}
                  {data.failures.length > 4 ? ` and ${data.failures.length - 4} more` : ''}. Those parts are left out below.
                </p>
              </div>
            )}
            {data.regional.length > 0 && (
              <ul className="headlines">
                {data.regional.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="section" aria-labelledby="countries">
            <div className="section-head">
              <h2 id="countries">Country by country</h2>
              <p>
                Each line shows DDoS attacks aimed at the country over the last 14 days, hour by hour. Red dots mark bursts
                far above the usual level.
              </p>
            </div>
            <ul className="country-grid">
              {data.countries.map((c) => (
                <li key={c.code}>
                  <article className="card country-card" aria-labelledby={`c-${c.code}`}>
                    <div className="card-head">
                      <h3 id={`c-${c.code}`}>{c.name}</h3>
                      {c.l3Target && <TrendBadge trend={c.l3Target.trend} />}
                    </div>
                    {c.l3Target ? (
                      <Chart points={c.l3Target.points} spikes={c.l3Target.spikes} label={`DDoS attacks aimed at ${c.name}`} />
                    ) : (
                      <p className="muted small">No DDoS series for this period.</p>
                    )}
                    <ul>
                      {c.findings.slice(0, 3).map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <Link className="more" href={`/country/${c.code.toLowerCase()}`}>
                      Full report for {c.name}
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  )
}
