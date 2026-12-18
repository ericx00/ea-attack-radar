'use client'

import Link from 'next/link'
import { useState } from 'react'

type CountryData = {
  code: string
  name: string
  spikes: number
  trendDir: 'up' | 'down' | 'flat'
}

const PATHS: Record<string, string> = {
  ET: 'M 185 95 L 212 92 L 242 94 L 268 98 L 288 105 L 305 100 L 320 106 L 334 118 L 346 136 L 354 156 L 342 167 L 326 177 L 310 186 L 292 194 L 274 200 L 256 197 L 240 190 L 222 182 L 204 173 L 190 158 L 180 140 L 176 120 L 180 106 Z',
  SS: 'M 108 128 L 128 118 L 150 110 L 170 105 L 180 106 L 176 120 L 180 140 L 190 158 L 204 173 L 192 184 L 177 194 L 158 198 L 140 193 L 125 182 L 112 166 L 106 150 Z',
  SO: 'M 305 100 L 320 106 L 334 118 L 346 136 L 354 156 L 368 150 L 385 136 L 396 118 L 393 135 L 386 162 L 375 192 L 360 222 L 344 254 L 328 274 L 316 260 L 308 244 L 304 226 L 304 208 L 310 186 L 326 177 L 342 167 Z',
  KE: 'M 256 197 L 274 200 L 292 194 L 304 208 L 304 226 L 308 244 L 316 260 L 302 272 L 288 278 L 272 274 L 258 264 L 248 248 L 242 230 L 240 214 Z',
  UG: 'M 192 184 L 204 173 L 222 182 L 240 190 L 256 197 L 240 214 L 242 230 L 232 240 L 218 244 L 206 240 L 196 228 L 192 212 L 190 198 Z',
  TZ: 'M 218 244 L 232 240 L 242 230 L 248 248 L 258 264 L 272 274 L 288 278 L 302 272 L 312 284 L 310 304 L 300 324 L 285 342 L 268 356 L 250 360 L 234 352 L 220 336 L 210 316 L 202 294 L 200 274 L 202 258 L 208 248 Z',
  RW: 'M 196 228 L 206 240 L 208 248 L 202 258 L 192 254 L 190 242 Z',
  BI: 'M 192 254 L 202 258 L 200 274 L 194 282 L 186 276 L 185 264 Z',
  CD: 'M 82 162 L 106 150 L 112 166 L 125 182 L 140 193 L 158 198 L 177 194 L 192 184 L 190 198 L 192 212 L 196 228 L 190 242 L 192 254 L 185 264 L 186 276 L 194 282 L 190 300 L 180 320 L 164 342 L 144 352 L 122 344 L 102 324 L 90 300 L 82 272 L 78 244 L 78 218 L 80 192 Z',
}

const LABEL_POS: Record<string, [number, number]> = {
  KE: [272, 238],
  UG: [218, 212],
  TZ: [258, 308],
  RW: [198, 244],
  BI: [191, 268],
  ET: [268, 148],
  SS: [142, 155],
  CD: [126, 260],
  SO: [358, 195],
}

function heatColor(spikes: number): string {
  if (spikes === 0) return 'var(--heat-0)'
  if (spikes <= 2) return 'var(--heat-1)'
  if (spikes <= 5) return 'var(--heat-2)'
  if (spikes <= 10) return 'var(--heat-3)'
  return 'var(--heat-4)'
}

export function AfricaMap({ countries }: { countries: CountryData[] }) {
  const [hover, setHover] = useState<string | null>(null)
  const lookup = Object.fromEntries(countries.map((c) => [c.code, c]))

  return (
    <div className="map-container">
      <div className="map-legend">
        <span className="map-legend-label">Attack intensity</span>
        <span className="map-legend-bar" />
        <span className="map-legend-range">
          <span>Low</span><span>High</span>
        </span>
      </div>
      <svg
        viewBox="60 90 360 290"
        className="africa-map"
        role="img"
        aria-label="Map of East Africa showing attack intensity by country"
      >
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="sweep" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.15" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="240" cy="230" r="130" fill="url(#sweep)" className="radar-pulse" />

        {Object.entries(PATHS).map(([code, d]) => {
          const data = lookup[code]
          const isHovered = hover === code
          return (
            <Link key={code} href={`/country/${code.toLowerCase()}`}>
              <g
                onMouseEnter={() => setHover(code)}
                onMouseLeave={() => setHover(null)}
                className={`map-country${isHovered ? ' map-country--active' : ''}`}
              >
                <path
                  d={d}
                  fill={data ? heatColor(data.spikes) : 'var(--surface-2)'}
                  stroke="var(--map-border)"
                  strokeWidth={isHovered ? 2.5 : 1.2}
                  filter={isHovered ? 'url(#glow)' : undefined}
                  style={{ transition: 'fill 300ms, stroke-width 200ms' }}
                />
                {LABEL_POS[code] && (
                  <text
                    x={LABEL_POS[code]![0]}
                    y={LABEL_POS[code]![1]}
                    className="map-label"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {code}
                  </text>
                )}
                {data && data.spikes > 0 && LABEL_POS[code] && (
                  <circle
                    cx={LABEL_POS[code]![0]}
                    cy={LABEL_POS[code]![1]! - 18}
                    r="4"
                    className="map-blip"
                  />
                )}
              </g>
            </Link>
          )
        })}
      </svg>

      {hover && lookup[hover] && (
        <div className="map-tooltip" role="status" aria-live="polite">
          <strong>{lookup[hover]!.name}</strong>
          <span>{lookup[hover]!.spikes} spike{lookup[hover]!.spikes !== 1 ? 's' : ''} detected</span>
          <span className={`map-trend map-trend--${lookup[hover]!.trendDir}`}>
            {lookup[hover]!.trendDir === 'up' ? 'Attacks rising' : lookup[hover]!.trendDir === 'down' ? 'Attacks falling' : 'Stable'}
          </span>
        </div>
      )}
    </div>
  )
}
