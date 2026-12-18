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
  KE: 'M 258 215 L 280 200 L 300 210 L 310 240 L 295 265 L 275 270 L 260 255 L 250 235 Z',
  UG: 'M 220 190 L 250 180 L 258 215 L 250 235 L 230 240 L 215 225 L 215 200 Z',
  TZ: 'M 250 235 L 275 270 L 295 265 L 310 290 L 290 340 L 250 345 L 230 310 L 220 280 L 230 240 Z',
  RW: 'M 215 225 L 230 240 L 225 255 L 208 250 L 205 235 Z',
  BI: 'M 208 250 L 225 255 L 220 280 L 205 275 L 200 260 Z',
  ET: 'M 258 115 L 340 130 L 360 170 L 330 195 L 300 210 L 280 200 L 258 215 L 250 180 L 240 150 Z',
  SS: 'M 170 145 L 240 150 L 250 180 L 220 190 L 215 200 L 190 210 L 165 195 L 155 170 Z',
  CD: 'M 100 180 L 155 170 L 165 195 L 190 210 L 215 225 L 205 235 L 208 250 L 200 260 L 205 275 L 190 310 L 150 330 L 120 310 L 100 270 L 95 230 Z',
  SO: 'M 300 210 L 330 195 L 360 170 L 380 165 L 370 220 L 340 270 L 310 290 L 295 265 L 310 240 Z',
}

const LABEL_POS: Record<string, [number, number]> = {
  KE: [278, 240],
  UG: [232, 210],
  TZ: [262, 300],
  RW: [214, 240],
  BI: [210, 265],
  ET: [295, 160],
  SS: [195, 180],
  CD: [145, 250],
  SO: [345, 230],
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
