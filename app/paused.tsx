import Link from 'next/link'

/** Shown until the site owner adds a Radar API token in Vercel. Honest about why there is no data. */
export function Paused() {
  return (
    <div className="paused" role="status">
      <h3>Live data is switched off</h3>
      <p>
        This site reads the Cloudflare Radar API with a read-only token that lives only in the hosting settings, never in the
        code. No token is set yet, so there is nothing to show.
      </p>
      <p>
        To run it yourself, create a free Cloudflare API token with the permission <strong>Account › Radar › Read</strong> and
        set it as <code>CLOUDFLARE_RADAR_TOKEN</code>. <Link href="/method">How it works</Link> explains every number the radar
        shows.
      </p>
    </div>
  )
}
