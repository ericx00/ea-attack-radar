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
  ET: 'M 294.5 98.2 L 299.8 102.6 L 304.9 100.3 L 313 102.5 L 320.6 106.4 L 322.8 109.7 L 326.7 112.8 L 330.3 118.5 L 333.2 121.6 L 330.2 125.9 L 327.2 130.5 L 328 136.1 L 332.9 136.3 L 336.9 137.3 L 335 140.7 L 338.3 146.1 L 341.5 150.7 L 344.8 154.2 L 373.3 165.7 L 380.7 165.7 L 356 194.8 L 344.7 195.2 L 336.9 202 L 331.3 202.2 L 328.9 205.3 L 323 205.3 L 319.4 202 L 311.5 206 L 308.9 210.1 L 303.1 209.3 L 299.1 208.5 L 285.3 200.1 L 279.2 200.1 L 276.3 196.9 L 276.3 191.5 L 271.7 189.9 L 266.6 179.3 L 262.6 177.1 L 261.1 173.2 L 256.7 168.5 L 251.3 167.8 L 254.3 162.2 L 258.9 162 L 260.2 159 L 260.1 150.3 L 262.7 140.2 L 266.8 137.5 L 267.7 133.5 L 271.4 126.1 L 276.7 121.3 L 280.2 111.7 L 281.6 103.4 L 291.8 105.4 L 294.5 98.2 Z',
  SS: 'M 260.1 151.5 L 260.2 159 L 258.9 162 L 254.3 162.2 L 251.3 167.8 L 256.7 168.5 L 261.1 173.2 L 262.6 177.1 L 266.6 179.3 L 271.7 189.9 L 265.8 196.3 L 260.5 202 L 255.1 206.5 L 249 206.5 L 241.9 208.8 L 236.4 206.6 L 232.8 209.2 L 225.1 202.8 L 223.1 198.6 L 218.2 200.7 L 214.2 200.1 L 207.9 200.5 L 202.6 192.5 L 201.2 189.4 L 194.7 185.6 L 192.5 179.8 L 188.9 175.6 L 183 170.5 L 182.9 167.4 L 178.2 163.5 L 172.2 159.7 L 177.9 156.8 L 180.2 148.1 L 182.6 143.6 L 188.8 142.3 L 190.3 145 L 194.8 150.6 L 200.4 149.8 L 206.7 150.1 L 216.5 152.1 L 221.3 148.3 L 225.5 143.5 L 232.8 149.1 L 237.3 148.1 L 241.7 141.1 L 246.5 135.8 L 245.7 130 L 243.6 127.2 L 248.9 126.7 L 253.5 125.2 L 252.5 132.3 L 253.5 139.3 L 258 143.1 L 259 146.5 L 258.9 151.3 L 260.1 151.5 Z',
  SO: 'M 397.6 131 L 402.2 130 L 406.3 126.7 L 409.6 126.7 L 409 135 L 409 140.1 L 407.2 143.6 L 404.7 154.1 L 400.5 164.9 L 395.2 177.3 L 387.7 191.5 L 380.2 202.3 L 370 215.6 L 361.2 223.4 L 348.2 233 L 340.1 240.4 L 330.5 252.2 L 328.5 257.3 L 321.4 251.6 L 321.3 216.3 L 328.9 205.3 L 331.3 202.2 L 336.9 202 L 344.7 195.2 L 356 194.8 L 380.7 165.7 L 386.7 157.6 L 390.7 151.6 L 390.7 146.6 L 390.7 136.8 L 390.7 132.8 L 397.6 131 Z',
  KE: 'M 321.4 251.6 L 326.6 259.6 L 320.4 263.4 L 318.3 267.5 L 315 268.2 L 313.8 275 L 311 278.9 L 309.3 285.4 L 305.8 288.6 L 293.3 278.9 L 292.7 273.3 L 261.1 253.5 L 259.5 242.2 L 262 238.3 L 266.3 231.8 L 269.5 224.8 L 265.6 213.6 L 264.6 208.8 L 260.5 202 L 265.8 196.3 L 271.7 189.9 L 276.3 191.5 L 276.3 196.9 L 279.2 200.1 L 285.3 200.1 L 296.3 208.4 L 301.1 208.2 L 308.9 210.1 L 311.5 206 L 319.4 202 L 323 205.3 L 328.9 205.3 L 321.3 216.3 L 321.4 251.6 Z',
  UG: 'M 241.8 253.2 L 232.3 253.1 L 229.2 254.3 L 224 257.2 L 221.9 248.9 L 224 245.2 L 224.5 237.5 L 226.3 233 L 229.6 227.9 L 233 225.3 L 235.8 221.9 L 232.3 220.6 L 232.8 209.2 L 236.4 206.6 L 241.9 208.8 L 249 206.5 L 255.1 206.5 L 260.5 202 L 264.6 208.8 L 265.6 213.6 L 269.5 224.8 L 266.3 231.8 L 262 238.3 L 259.5 242.2 L 259.6 252.5 L 241.8 253.2 Z',
  TZ: 'M 259.6 252.5 L 292.7 273.3 L 293.3 278.9 L 305.8 288.6 L 301.8 300.5 L 302.3 306 L 307.9 309.6 L 305.7 317.9 L 306.2 320.9 L 305.6 325.5 L 308.7 331.6 L 312.3 341.2 L 315.5 343.3 L 308.6 348.9 L 299 352.7 L 293.8 352.5 L 290.7 355.4 L 284.6 355.7 L 271.9 354.2 L 265.3 354.9 L 262.9 341.8 L 259.9 337.2 L 258.1 334.6 L 249.6 332.8 L 244.7 329.8 L 239.1 328.2 L 235.6 326.6 L 232 324.1 L 227.3 311.9 L 222.2 306.5 L 220.5 300.8 L 221.4 295.8 L 219.8 286.9 L 223.4 286.4 L 226.6 282.9 L 230 277.9 L 232 272.7 L 229.6 266.7 L 232.7 259.7 L 229.2 254.3 L 232.3 253.1 L 241.8 253.2 L 259.6 252.5 Z',
  RW: 'M 229.2 254.3 L 232.7 259.7 L 232.2 265.4 L 225 266 L 222.3 271.5 L 217 270.8 L 217.8 265.5 L 219.4 259 L 221.9 256.3 L 229.2 254.3 Z',
  BI: 'M 219.8 286.9 L 219.2 275.2 L 217 270.8 L 222.3 271.5 L 225 266 L 229.6 266.7 L 230.1 270.5 L 232.1 275.8 L 226.6 282.9 L 223.4 286.4 L 219.8 286.9 Z',
  CD: 'M 232.8 209.2 L 232.3 220.6 L 235.8 221.9 L 233 225.3 L 229.6 227.9 L 226.3 233 L 224.5 237.5 L 224 245.2 L 221.9 248.9 L 221.9 256.3 L 219.4 259 L 219 264.7 L 217 270.8 L 219.2 275.2 L 219.8 286.9 L 221.4 295.8 L 220.5 300.8 L 222.2 306.5 L 227.3 311.9 L 232 324.1 L 228.6 323.1 L 216.8 324.8 L 212 332.1 L 214 336.4 L 212.4 347.9 L 211.4 357.6 L 219.8 363.1 L 222.9 371.8 L 216.3 371.7 L 212.7 366.4 L 209.5 362.2 L 202.8 360.9 L 200.8 355.8 L 195.5 358.9 L 188.5 357.5 L 185.6 353.1 L 180.1 352.2 L 176 352.5 L 175.5 349.4 L 172.5 349.2 L 168.5 348.6 L 163.1 350.1 L 159.3 349.8 L 157.6 339.2 L 154.7 335.6 L 154.1 329.6 L 155.3 323.8 L 153.6 320 L 153.4 313.9 L 142.8 314 L 143.6 310.5 L 139.2 310.6 L 133.3 312.6 L 131.1 318.3 L 125 319.3 L 122.1 320.7 L 116.3 321.5 L 113 316.4 L 111 313.3 L 108.5 307.5 L 106.3 300.2 L 80.6 300.1 L 77.5 301.3 L 71.4 302.4 L 70.2 299.4 L 72.7 294.1 L 77.3 289.6 L 82.6 286.9 L 87.3 287 L 91.1 291.4 L 96.2 285.4 L 101.3 280.6 L 103.5 277.5 L 103.2 269.6 L 107 260.1 L 111 255.1 L 116.8 250.5 L 117.8 247.4 L 118 243.8 L 119.4 240.5 L 118.9 235 L 120 226.4 L 121.7 220.3 L 124.3 215.1 L 124.9 209.3 L 125.6 202.5 L 129 197.6 L 133.7 194.5 L 140.9 197.8 L 146.4 201.3 L 152.8 202.3 L 159.3 204.2 L 161.9 198.3 L 167.1 198.6 L 176.8 193.7 L 180.2 195.8 L 184.4 193.1 L 187.6 192.3 L 194.2 193.3 L 199.8 193.5 L 207.9 200.5 L 211.8 201.7 L 218.2 200.7 L 223.1 198.6 L 225.1 202.8 L 232.8 209.2 Z',
}

const LABEL_POS: Record<string, [number, number]> = {
  ET: [304, 155],
  SS: [227, 165],
  SO: [374, 177],
  KE: [294, 231],
  UG: [242, 231],
  TZ: [263, 306],
  RW: [225, 262],
  BI: [225, 276],
  CD: [165, 280],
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
