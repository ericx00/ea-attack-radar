import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { LICENCE_URL, RADAR_URL, REPO_URL, SITE_NAME } from '@/lib/site'
import { Nav } from './nav'
import './globals.css'

export const metadata: Metadata = {
  title: { default: `${SITE_NAME}: DDoS, outages and route hijacks in East Africa`, template: `%s | ${SITE_NAME}` },
  description:
    'Weekly DDoS and web attack trends, internet outages and BGP route hijacks for Kenya, Uganda, Tanzania, Rwanda, Ethiopia and their neighbours, built on Cloudflare Radar with automatic spike detection.',
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#151a1f' },
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page render per request, which the CSP nonce requires.
  await headers()
  return (
    <html lang="en-KE">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <header className="site-header">
          <div className="wrap">
            <Link className="brand" href="/">
              <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
                <rect width="32" height="32" rx="7" fill="var(--accent)" />
                <circle cx="16" cy="16" r="9" fill="none" stroke="var(--accent-text)" strokeWidth="2" opacity="0.55" />
                <circle cx="16" cy="16" r="4.5" fill="none" stroke="var(--accent-text)" strokeWidth="2" opacity="0.8" />
                <path d="M16 16 23 9" stroke="var(--accent-text)" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              {SITE_NAME}
            </Link>
            <Nav />
          </div>
        </header>
        <main id="main" className="wrap" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <div className="wrap">
            <div>
              <p>
                <strong>Data:</strong>{' '}
                <a href={RADAR_URL} rel="noopener noreferrer">
                  Cloudflare Radar
                </a>
                , licensed{' '}
                <a href={LICENCE_URL} rel="noopener noreferrer">
                  CC BY-NC 4.0
                </a>
                . Analysis and findings are this project&rsquo;s own and are not endorsed by Cloudflare.
              </p>
              <p>Built by Erick Muteti. Code MIT licensed.</p>
            </div>
            <ul className="footer-links" aria-label="Project links">
              <li>
                <a href={REPO_URL} rel="noopener noreferrer">
                  Source code
                </a>
              </li>
              <li>
                <Link href="/method">How it works</Link>
              </li>
              <li>
                <a href={`${REPO_URL}/actions`} rel="noopener noreferrer">
                  Test runs
                </a>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  )
}
