import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  toDateString,
  currentMonth,
  monthBounds,
  lastNMonths,
  monthLabel,
  nextDueDate,
  isDue,
} from '../../utils/dates'

describe('toDateString', () => {
  it('converts a Date object to YYYY-MM-DD', () => {
    expect(toDateString(new Date('2026-03-11T12:00:00Z'))).toBe('2026-03-11')
  })

  it('converts a date string to YYYY-MM-DD', () => {
    expect(toDateString('2026-01-05T00:00:00Z')).toBe('2026-01-05')
  })

  it('preserves UTC date (not local timezone)', () => {
    // A Date created from ISO string is parsed as UTC
    const d = new Date('2026-12-31T23:59:59Z')
    expect(toDateString(d)).toBe('2026-12-31')
  })
})

describe('currentMonth', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-11T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns YYYY-MM format', () => {
    expect(currentMonth()).toBe('2026-03')
  })

  it('updates when month changes', () => {
    vi.setSystemTime(new Date('2026-04-01T00:00:00Z'))
    expect(currentMonth()).toBe('2026-04')
  })
})

describe('monthBounds', () => {
  it('returns correct bounds for a 31-day month', () => {
    const { start, end } = monthBounds('2026-03')
    expect(start).toBe('2026-03-01')
    expect(end).toBe('2026-03-31')
  })

  it('returns correct bounds for a 30-day month', () => {
    const { start, end } = monthBounds('2026-04')
    expect(start).toBe('2026-04-01')
    expect(end).toBe('2026-04-30')
  })

  it('returns correct end for February in a non-leap year', () => {
    const { start, end } = monthBounds('2025-02')
    expect(start).toBe('2025-02-01')
    expect(end).toBe('2025-02-28')
  })

  it('returns correct end for February in a leap year', () => {
    const { start, end } = monthBounds('2024-02')
    expect(start).toBe('2024-02-01')
    expect(end).toBe('2024-02-29')
  })

  it('returns correct bounds for December', () => {
    const { start, end } = monthBounds('2026-12')
    expect(start).toBe('2026-12-01')
    expect(end).toBe('2026-12-31')
  })
})

describe('lastNMonths', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-15T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns N months most recent first', () => {
    expect(lastNMonths(3)).toEqual(['2026-03', '2026-02', '2026-01'])
  })

  it('crosses year boundary correctly', () => {
    expect(lastNMonths(4)).toEqual(['2026-03', '2026-02', '2026-01', '2025-12'])
  })

  it('returns 1 month when n=1', () => {
    expect(lastNMonths(1)).toEqual(['2026-03'])
  })

  it('returns empty array when n=0', () => {
    expect(lastNMonths(0)).toEqual([])
  })
})

describe('monthLabel', () => {
  it('formats March 2026', () => {
    expect(monthLabel('2026-03')).toMatch(/Mar.*2026/)
  })

  it('formats January', () => {
    expect(monthLabel('2026-01')).toMatch(/Jan.*2026/)
  })

  it('formats December', () => {
    expect(monthLabel('2025-12')).toMatch(/Dec.*2025/)
  })
})

describe('nextDueDate', () => {
  it('adds 1 day for daily', () => {
    expect(nextDueDate('2026-03-11', 'daily')).toBe('2026-03-12')
  })

  it('adds 7 days for weekly', () => {
    expect(nextDueDate('2026-03-11', 'weekly')).toBe('2026-03-18')
  })

  it('adds 14 days for biweekly', () => {
    expect(nextDueDate('2026-03-11', 'biweekly')).toBe('2026-03-25')
  })

  it('adds 1 month for monthly', () => {
    expect(nextDueDate('2026-03-11', 'monthly')).toBe('2026-04-11')
  })

  it('adds 1 year for yearly', () => {
    expect(nextDueDate('2026-03-11', 'yearly')).toBe('2027-03-11')
  })

  it('overflows to next month when adding a month from the 31st (Mar 31 → May 1, JS Date behavior)', () => {
    // JavaScript Date.setMonth overflows: April only has 30 days, so Apr 31 → May 1
    expect(nextDueDate('2026-03-31', 'monthly')).toBe('2026-05-01')
  })

  it('crosses year boundary for monthly (Dec → Jan)', () => {
    expect(nextDueDate('2026-12-15', 'monthly')).toBe('2027-01-15')
  })

  it('returns unchanged date for unknown frequency', () => {
    // No matching case in switch → date unchanged
    const result = nextDueDate('2026-03-11', 'unknown')
    expect(result).toBe('2026-03-11')
  })
})

describe('isDue', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-11T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns true for a past date', () => {
    expect(isDue('2026-03-10')).toBe(true)
  })

  it('returns true for today (midnight UTC is before noon)', () => {
    expect(isDue('2026-03-11')).toBe(true)
  })

  it('returns false for a future date', () => {
    expect(isDue('2026-03-12')).toBe(false)
  })

  it('returns false for far future', () => {
    expect(isDue('2027-01-01')).toBe(false)
  })
})
