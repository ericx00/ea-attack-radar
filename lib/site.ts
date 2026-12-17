export const SITE_NAME = 'East Africa Attack Radar'
export const REPO_URL = 'https://github.com/ericx00/ea-attack-radar'
export const RADAR_URL = 'https://radar.cloudflare.com'
export const LICENCE_URL = 'https://creativecommons.org/licenses/by-nc/4.0/'

/** The token is read on the server only. It never reaches the browser or the repository. */
export function radarToken(): string | null {
  const t = process.env.CLOUDFLARE_RADAR_TOKEN?.trim()
  return t ? t : null
}
