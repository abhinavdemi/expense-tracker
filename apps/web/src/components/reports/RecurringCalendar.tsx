'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatAmount } from '@expense-tracker/shared'

interface RecurringTemplate {
  id: string
  title: string
  amount: number
  currency: string
  next_due_date: string
  is_active: boolean
  category: { name: string; icon: string; color: string } | null
  recurring_config: { frequency: string }
}

const FREQ_LABELS: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
}

export function RecurringCalendar() {
  const [templates, setTemplates] = useState<RecurringTemplate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/recurring')
      .then((r) => r.json())
      .then((data) => { setTemplates(Array.isArray(data) ? data : []); setLoading(false) })
  }, [])

  const today = new Date().toISOString().split('T')[0]
  const due = templates.filter((t) => t.next_due_date <= today && t.is_active)
  const upcoming = templates.filter((t) => t.next_due_date > today && t.is_active)
  const inactive = templates.filter((t) => !t.is_active)

  if (loading) return <div className="py-12 text-center text-muted-foreground">Loading…</div>

  const renderTemplate = (t: RecurringTemplate) => (
    <div key={t.id} className="flex items-center justify-between py-2 border-b last:border-0">
      <div className="flex items-center gap-3">
        <span className="text-xl">{t.category?.icon ?? '📦'}</span>
        <div>
          <p className="text-sm font-medium">{t.title}</p>
          <p className="text-xs text-muted-foreground">
            {FREQ_LABELS[t.recurring_config?.frequency] ?? t.recurring_config?.frequency} •{' '}
            Next: {t.next_due_date}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold">{formatAmount(t.amount, t.currency)}</p>
        <p className="text-xs text-muted-foreground">{t.category?.name}</p>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      {due.length > 0 && (
        <Card className="border-red-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <span>🔴</span> Overdue / Due Today ({due.length})
            </CardTitle>
          </CardHeader>
          <CardContent>{due.map(renderTemplate)}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Upcoming Recurring ({upcoming.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No upcoming recurring expenses</p>
          ) : (
            upcoming.map(renderTemplate)
          )}
        </CardContent>
      </Card>

      {inactive.length > 0 && (
        <Card className="opacity-60">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-muted-foreground">Inactive ({inactive.length})</CardTitle>
          </CardHeader>
          <CardContent>{inactive.map(renderTemplate)}</CardContent>
        </Card>
      )}
    </div>
  )
}
