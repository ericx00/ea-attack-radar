import { eat, sparklinePath, type Point, type Spike } from '@/lib/analysis'

type Props = { points: Point[]; spikes?: Spike[]; label: string; width?: number; height?: number; showAxis?: boolean }

/** A dependency-free SVG line chart, rendered on the server. Spikes are marked with dots. */
export function Chart({ points, spikes = [], label, width = 320, height = 72, showAxis = false }: Props) {
  if (points.length < 2) return <p className="muted small">No data for this period.</p>
  const line = sparklinePath(points, width, height)
  const coords = line.split(' ').map((p) => p.split(',').map(Number) as [number, number])
  const marks = spikes
    .map((s) => points.findIndex((p) => p.t === s.peakAt))
    .filter((i) => i >= 0)
    .map((i) => coords[i]!)
  const summary = `${label}. ${points.length} hourly points from ${eat(points[0]!.t)} to ${eat(points.at(-1)!.t)}.${
    spikes.length ? ` ${spikes.length} spike${spikes.length === 1 ? '' : 's'} marked.` : ''
  }`
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={summary}>
        <line x1="0" y1={height - 1} x2={width} y2={height - 1} className="chart-base" />
        <polyline points={line} className="chart-line" vectorEffect="non-scaling-stroke" />
        {marks.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.5" className="chart-spike" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {showAxis && (
        <figcaption className="chart-axis small muted">
          <span>{eat(points[0]!.t)}</span>
          <span>{eat(points.at(-1)!.t)}</span>
        </figcaption>
      )}
    </figure>
  )
}
