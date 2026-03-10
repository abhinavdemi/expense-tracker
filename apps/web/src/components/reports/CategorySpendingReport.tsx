'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { CategoryPieChart } from './CategoryPieChart'
import { formatAmount } from '@expense-tracker/shared'
import type { DashboardSummary } from '@expense-tracker/shared'

export function CategorySpendingReport() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [currency, setCurrency] = useState('USD')

  useEffect(() => {
    Promise.all([
      fetch('/api/reports/dashboard').then((r) => r.json()),
      fetch('/api/profile').then((r) => r.json()),
    ]).then(([dash, profile]) => {
      setData(dash)
      setCurrency(profile.base_currency ?? 'USD')
    })
  }, [])

  if (!data) return <div className="py-12 text-center text-muted-foreground">Loading…</div>

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Category Breakdown</CardTitle></CardHeader>
          <CardContent>
            <CategoryPieChart data={data.category_breakdown} currency={currency} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Spending by Category</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {data.category_breakdown.map((cat) => (
              <div key={cat.category_id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{cat.category_icon} {cat.category_name}</span>
                  <span className="font-medium">{formatAmount(cat.total, currency)}</span>
                </div>
                <Progress value={cat.percentage} style={{ '--progress-color': cat.category_color } as React.CSSProperties} />
                <p className="text-xs text-muted-foreground">{cat.percentage.toFixed(1)}% • {cat.count} transactions</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
