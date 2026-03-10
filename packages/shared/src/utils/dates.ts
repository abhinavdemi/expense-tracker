/**
 * Format a date string or Date object to YYYY-MM-DD
 */
export function toDateString(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toISOString().split('T')[0]
}

/**
 * Get current month in YYYY-MM format
 */
export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7)
}

/**
 * Get start and end dates of a month (YYYY-MM)
 */
export function monthBounds(month: string): { start: string; end: string } {
  const [year, mon] = month.split('-').map(Number)
  const start = new Date(year, mon - 1, 1)
  const end = new Date(year, mon, 0)
  return { start: toDateString(start), end: toDateString(end) }
}

/**
 * Get last N months as YYYY-MM strings (most recent first)
 */
export function lastNMonths(n: number): string[] {
  const months: string[] = []
  const now = new Date()
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(d.toISOString().slice(0, 7))
  }
  return months
}

/**
 * Human-readable month label e.g. "Mar 2026"
 */
export function monthLabel(month: string): string {
  const [year, mon] = month.split('-').map(Number)
  return new Date(year, mon - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Calculate next due date for a recurring expense
 */
export function nextDueDate(lastDate: string, frequency: string): string {
  const d = new Date(lastDate)
  switch (frequency) {
    case 'daily':
      d.setDate(d.getDate() + 1)
      break
    case 'weekly':
      d.setDate(d.getDate() + 7)
      break
    case 'biweekly':
      d.setDate(d.getDate() + 14)
      break
    case 'monthly':
      d.setMonth(d.getMonth() + 1)
      break
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1)
      break
  }
  return toDateString(d)
}

/**
 * Check if a date string is today or in the past
 */
export function isDue(dateStr: string): boolean {
  return new Date(dateStr) <= new Date()
}
