import type { Metadata } from 'next'
import { LICENCE_URL, RADAR_URL, REPO_URL } from '@/lib/site'

export const metadata: Metadata = { title: 'How it works' }

export default function Method() {
  return (
    <article className="section-tight prose">
      <h1>How it works</h1>
      <p className="lead">
        Global dashboards rarely zoom in on East Africa. This site asks Cloudflare Radar the same questions for nine
        countries at once, then does the reading for you.
      </p>

      <h2>The countries</h2>
      <p>
        The eight members of the East African Community (Kenya, Uganda, Tanzania, Rwanda, Burundi, South Sudan, DR Congo and
        Somalia) plus Ethiopia. Times are shown in East Africa Time (UTC+3).
      </p>

      <h2>What each number means</h2>
      <p>
        <strong>DDoS attacks aimed at a country.</strong> Network-layer (layer 3 and 4) attacks that Cloudflare mitigated,
        filtered by target location, hour by hour for 14 days. Radar publishes these as a normalised index, not raw packet
        counts, so the charts show shape and change, and countries are compared by trend rather than by size.
      </p>
      <p>
        <strong>Web attack traffic sent from a country.</strong> Application-layer (layer 7) requests that Cloudflare blocked,
        filtered by where they came from. Radar&rsquo;s layer 7 location filter means the source of the requests, not the
        target, so this measures how much attack traffic leaves the country&rsquo;s networks: infected phones, routers and
        rented servers. It is labelled that way on purpose. Many dashboards get this backwards.
      </p>
      <p>
        <strong>Where web attacks come from.</strong> For attacks aimed at a country, the share sent from each source
        country over the last 7 days. A source country is where the connection came from, which is often a cloud server or a
        hijacked device rather than the attacker&rsquo;s home.
      </p>
      <p>
        <strong>World ranking.</strong> Each country&rsquo;s place among the top 100 targets of web attacks worldwide, with
        its share of all such traffic.
      </p>
      <p>
        <strong>Outages.</strong> Internet disruptions that Radar&rsquo;s team verified and logged, with their cause (for
        example a cable cut, power failure or government shutdown), over 90 days.
      </p>
      <p>
        <strong>Route hijacks and leaks.</strong> BGP events from the last 30 days where a network in the country announced
        someone else&rsquo;s addresses, or had its own addresses announced by someone else. Radar gives each suspected
        hijack a confidence score out of 10. Low scores are often harmless mistakes, so the site shows the score next to
        every event instead of calling them all attacks.
      </p>

      <h2>Finding the spikes</h2>
      <p>
        Attack traffic is bursty: one large attack can be hundreds of times the usual level. An average would be dragged up
        by that one attack and hide the next. So each series is compared with its <em>median</em>, and spread is measured
        with the median absolute deviation, both of which ignore outliers. An hour counts as unusual when it is at least six
        robust standard deviations above the median and at least three times the median. Unusual hours next to each other
        merge into one burst, and the three biggest bursts are shown with their peak time and size.
      </p>

      <h2>This week against last week</h2>
      <p>
        The 14-day series is split in two. The trend badge compares the average of the latest 7 days with the 7 days before.
        Changes within 15% either way are shown as flat, because normalised indexes move a little even when nothing happens.
      </p>

      <h2>The findings</h2>
      <p>
        Every sentence on the site is built by code from numbers Radar returned, with no language model in the loop, so
        nothing is invented. The rules are in <code>lib/dashboard.ts</code> and covered by tests.
      </p>

      <h2>Cost and privacy</h2>
      <p>
        The site runs on a free Vercel plan and a free Cloudflare API token with read-only Radar permission. Answers are
        cached for an hour, so a full refresh costs about 39 API calls an hour, far inside Radar&rsquo;s limits. No visitor
        data is collected.
      </p>

      <h2>Data licence</h2>
      <p>
        Data comes from <a href={RADAR_URL} rel="noopener noreferrer">Cloudflare Radar</a> and is licensed{' '}
        <a href={LICENCE_URL} rel="noopener noreferrer">
          CC BY-NC 4.0
        </a>
        , which allows non-commercial use with credit. The analysis is this project&rsquo;s own. The code is MIT licensed
        and on <a href={REPO_URL} rel="noopener noreferrer">GitHub</a>.
      </p>
    </article>
  )
}
