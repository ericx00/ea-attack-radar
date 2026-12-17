import { describe, expect, it } from 'vitest'
import { findSpikes, formatChange, formatMultiple, mad, median, sparklinePath, toPoints, weekOnWeek, eat } from '@/lib/analysis'
import { series } from './fixtures'

describe('toPoints', () => {
  it('pairs timestamps with numeric values and drops junk', () => {
    expect(toPoints({ timestamps: ['a', 'b', 'c'], values: ['1.5', 'x', 2] })).toEqual([
      { t: 'a', v: 1.5 },
      { t: 'c', v: 2 },
    ])
    expect(toPoints(undefined)).toEqual([])
  })
})

describe('median and mad', () => {
  it('ignores a single huge outlier', () => {
    const v = [10, 11, 9, 10, 12, 10, 1000]
    expect(median(v)).toBe(10)
    expect(mad(v)).toBeCloseTo(1.4826, 3)
  })
})

describe('findSpikes', () => {
  it('finds one burst and reports its size against the median', () => {
    const pts = toPoints(series({ burstAt: 200, burst: 90 }))
    const spikes = findSpikes(pts)
    expect(spikes).toHaveLength(1)
    expect(spikes[0]!.peakAt).toBe(pts[200]!.t)
    expect(spikes[0]!.multiple).toBeGreaterThan(8)
  })

  it('finds nothing in a steady series', () => {
    expect(findSpikes(toPoints(series()))).toEqual([])
  })

  it('merges neighbouring unusual hours into one burst', () => {
    const s = series()
    s.values[100] = '70'
    s.values[101] = '95'
    s.values[102] = '60'
    const spikes = findSpikes(toPoints(s))
    expect(spikes).toHaveLength(1)
    expect(spikes[0]!.start).toBe(s.timestamps[100])
    expect(spikes[0]!.peakAt).toBe(s.timestamps[101])
    expect(spikes[0]!.end).toBe(s.timestamps[102])
  })

  it('handles a near-silent series without flagging every blip', () => {
    const s = series({ base: 0 })
    s.values = s.values.map(() => '0')
    s.values[50] = '100'
    s.values[51] = '3'
    const spikes = findSpikes(toPoints(s))
    expect(spikes).toHaveLength(1)
    expect(spikes[0]!.multiple).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('weekOnWeek', () => {
  it('reports a rise', () => {
    const t = weekOnWeek(toPoints(series({ base: 10, secondWeek: 15 })))
    expect(t.direction).toBe('up')
    expect(t.change).toBeGreaterThan(0.4)
  })
  it('calls small moves flat', () => {
    expect(weekOnWeek(toPoints(series({ base: 10, secondWeek: 10.5 }))).direction).toBe('flat')
  })
  it('has no baseline when last week was all zero', () => {
    const s = series({ base: 0, secondWeek: 5 })
    s.values = s.values.map((v, i) => (i < 168 ? '0' : v))
    expect(weekOnWeek(toPoints(s))).toEqual({ change: null, direction: 'up' })
  })
})

describe('formatting', () => {
  it('writes changes and multiples in plain words', () => {
    expect(formatChange(0.42)).toBe('up 42%')
    expect(formatChange(-0.1)).toBe('down 10%')
    expect(formatChange(null)).toBe('no baseline')
    expect(formatMultiple(8.26)).toBe('8.3 times the usual level')
    expect(formatMultiple(42.4)).toBe('42 times the usual level')
  })
  it('shows times in East Africa Time', () => {
    expect(eat('2026-12-10T11:00:00Z')).toMatch(/14:00 EAT$/)
  })
  it('draws a sparkline inside its box', () => {
    const path = sparklinePath(toPoints(series({ burstAt: 10 })), 100, 50)
    const ys = path.split(' ').map((p) => Number(p.split(',')[1]))
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(2)
    expect(Math.max(...ys)).toBeLessThanOrEqual(48)
  })
})
