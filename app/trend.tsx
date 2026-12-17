import { formatChange, type Trend } from '@/lib/analysis'

/** Up is shown as bad (more attacks), down as good. The words carry the meaning; colour only repeats it. */
export function TrendBadge({ trend }: { trend: Trend }) {
  const tone = trend.direction === 'up' ? 'bad' : trend.direction === 'down' ? 'ok' : 'neutral'
  return <span className={`badge ${tone}`}>{trend.direction === 'unknown' ? 'No baseline' : formatChange(trend.change)}</span>
}
