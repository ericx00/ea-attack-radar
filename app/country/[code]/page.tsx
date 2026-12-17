import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isCountryCode, countryName } from '@/lib/countries'
import { getDashboard } from '@/lib/dashboard'
import { eat, eatDay, formatMultiple } from '@/lib/analysis'
import { radarToken, RADAR_URL } from '@/lib/site'
import { Chart } from '../../chart'
import { TrendBadge } from '../../trend'
import { Paused } from '../../paused'

type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = (await params).code.toUpperCase()
  return isCountryCode(code) ? { title: `${countryName(code)} attack report` } : {}
}

export default async function CountryPage({ params }: Props) {
  const code = (await params).code.toUpperCase()
  if (!isCountryCode(code)) notFound()
  const name = countryName(code)
  const token = radarToken()
  const data = token ? await getDashboard(token) : null
  const c = data?.countries.find((x) => x.code === code)

  return (
    <article className="section">
      <p>
        <Link className="back" href="/">
          All countries
        </Link>
      </p>
      <h1>{name}: attacks, outages and route hijacks</h1>
      {!data || !c ? (
        <Paused />
      ) : (
        <>
          <p className="lead">{`Data read ${eat(data.generatedAt)}.`}</p>
          <ul className="headlines">
            {c.findings.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>

          <div className="split">
            <section className="card" aria-labelledby="l3">
              <div className="card-head">
                <h2 id="l3" className="card-title">
                  DDoS attacks aimed at {name}
                </h2>
                {c.l3Target && <TrendBadge trend={c.l3Target.trend} />}
              </div>
              <p className="small muted">Network-layer (layer 3 and 4) attacks, by target location. Last 14 days, hourly.</p>
              {c.l3Target ? (
                <>
                  <Chart points={c.l3Target.points} spikes={c.l3Target.spikes} label={`DDoS attacks aimed at ${name}`} showAxis />
                  <SpikeList spikes={c.l3Target.spikes} />
                </>
              ) : (
                <p className="muted">Not available right now.</p>
              )}
            </section>

            <section className="card" aria-labelledby="l7">
              <div className="card-head">
                <h2 id="l7" className="card-title">
                  Web attack traffic sent from {name}
                </h2>
                {c.l7Source && <TrendBadge trend={c.l7Source.trend} />}
              </div>
              <p className="small muted">
                Application-layer (layer 7) requests that Cloudflare blocked, by the country they came from. A rise usually
                means more infected devices or rented servers in the country.
              </p>
              {c.l7Source ? (
                <>
                  <Chart points={c.l7Source.points} spikes={c.l7Source.spikes} label={`Web attack traffic sent from ${name}`} showAxis />
                  <SpikeList spikes={c.l7Source.spikes} />
                </>
              ) : (
                <p className="muted">Not available right now.</p>
              )}
            </section>
          </div>

          <section className="section-tight" aria-labelledby="origins">
            <h2 id="origins">Where web attacks on {name} come from</h2>
            {c.l7Origins && c.l7Origins.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <caption>Share of application-layer attack traffic aimed at {name}, last 7 days</caption>
                  <thead>
                    <tr>
                      <th scope="col">Source country</th>
                      <th scope="col" className="num">
                        Share
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.l7Origins.map((o) => (
                      <tr key={o.code}>
                        <th scope="row">{o.name}</th>
                        <td className="num">{o.share.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">Not available right now.</p>
            )}
            <p className="small muted">
              The source country is where the attacking connection came from, which is often a rented server or a hijacked
              device, not where the attacker lives.
            </p>
          </section>

          <section className="section-tight" aria-labelledby="outages">
            <h2 id="outages">Internet outages, last 90 days</h2>
            {c.outages && c.outages.items.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <caption>
                    {c.outages.total} outage{c.outages.total === 1 ? '' : 's'} logged by Cloudflare Radar
                    {c.outages.total > c.outages.items.length ? `, latest ${c.outages.items.length} shown` : ''}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Began</th>
                      <th scope="col">Ended</th>
                      <th scope="col">Cause</th>
                      <th scope="col">Scope</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.outages.items.map((o) => (
                      <tr key={o.id}>
                        <td>{eatDay(o.start)}</td>
                        <td>{o.end ? eatDay(o.end) : 'Ongoing'}</td>
                        <td>{o.cause}</td>
                        <td>{o.scope ?? o.type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">{c.outages ? 'None logged.' : 'Not available right now.'}</p>
            )}
          </section>

          <section className="section-tight" aria-labelledby="bgp">
            <h2 id="bgp">Route hijacks and leaks, last 30 days</h2>
            <p className="small muted">
              A hijack is a network announcing addresses that belong to someone else, which can redirect traffic. Radar
              flags suspected hijacks with a confidence score out of 10; many low scores are harmless misconfigurations.
            </p>
            {c.hijacks && c.hijacks.items.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <caption>{c.hijacks.total} suspected hijack{c.hijacks.total === 1 ? '' : 's'} involving {name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Started</th>
                      <th scope="col">Announced by</th>
                      <th scope="col">Owner of the addresses</th>
                      <th scope="col" className="num">
                        Confidence
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.hijacks.items.map((h) => (
                      <tr key={h.id}>
                        <td>{eat(h.start)}</td>
                        <td>{h.hijacker}</td>
                        <td>{h.victims.join(', ') || 'Unknown'}</td>
                        <td className="num">{h.confidence}/10</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">{c.hijacks ? 'No suspected hijacks.' : 'Hijack data is not available right now.'}</p>
            )}
            {c.leaks && c.leaks.items.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <caption>{c.leaks.total} route leak{c.leaks.total === 1 ? '' : 's'} involving {name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Detected</th>
                      <th scope="col">Leaked by</th>
                      <th scope="col" className="num">
                        Address blocks
                      </th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.leaks.items.map((l) => (
                      <tr key={l.id}>
                        <td>{eat(l.detected)}</td>
                        <td>{l.leaker}</td>
                        <td className="num">{l.prefixes}</td>
                        <td>{l.finished ? 'Over' : 'Ongoing'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">{c.leaks ? 'No route leaks.' : 'Leak data is not available right now.'}</p>
            )}
            <p className="small">
              <a href={`${RADAR_URL}/${code.toLowerCase()}`} rel="noopener noreferrer">
                See {name} on Cloudflare Radar
              </a>
            </p>
          </section>
        </>
      )}
    </article>
  )
}

function SpikeList({ spikes }: { spikes: Array<{ peakAt: string; multiple: number; start: string; end: string }> }) {
  if (spikes.length === 0) return <p className="small muted">No unusual bursts in this period.</p>
  return (
    <ul className="small">
      {spikes.map((s) => (
        <li key={s.peakAt}>
          Peak {eat(s.peakAt)}, {formatMultiple(s.multiple)}
          {s.start !== s.end ? ` (unusual from ${eat(s.start)} to ${eat(s.end)})` : ''}
        </li>
      ))}
    </ul>
  )
}
