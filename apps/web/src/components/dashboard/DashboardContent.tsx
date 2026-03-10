'use client'

import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, DollarSign, Receipt, AlertTriangle, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { CategoryPieChart } from '@/components/reports/CategoryPieChart'
import { MonthlyTrendChart } from '@/components/reports/MonthlyTrendChart'
import { formatAmount } from '@expense-tracker/shared'
import type { DashboardSummary } from '@expense-tracker/shared'

export function DashboardContent() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [baseCurrency, setBaseCurrency] = useState('USD')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [dashRes, profileRes] = await Promise.all([
        fetch('/api/reports/dashboard'),
        fetch('/api/profile'),
      ])
      if (dashRes.ok) setData(await dashRes.json())
      if (profileRes.ok) {
        const p = await profileRes.json()
        setBaseCurrency(p.base_currency ?? 'USD')
      }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return null // handled by Suspense

  const fmt = (amount: number) => formatAmount(amount, baseCurrency)
  const changeIsPositive = (data?.change_percentage ?? 0) >= 0

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This Month</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fmt(data?.current_month_total ?? 0)}</div>
            <div className="flex items-center gap-1 mt-1 text-xs">
              {changeIsPositive ? (
                <TrendingUp className="h-3 w-3 text-red-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-green-500" />
              )}
              <span className={changeIsPositive ? 'text-red-500' : 'text-green-500'}>
                {Math.abs(data?.change_percentage ?? 0).toFixed(1)}% vs last month
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Last Month</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fmt(data?.previous_month_total ?? 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">Previous period total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Top Category</CardTitle>
            <span className="text-lg">{data?.category_breakdown?.[0]?.category_icon ?? '📦'}</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold truncate">
              {data?.category_breakdown?.[0]?.category_name ?? '—'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {fmt(data?.category_breakdown?.[0]?.total ?? 0)} (
              {data?.category_breakdown?.[0]?.percentage.toFixed(0)}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recurring</CardTitle>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.upcoming_recurring?.length ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Due in next 7 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data?.category_breakdown && data.category_breakdown.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Spending by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <CategoryPieChart data={data.category_breakdown} currency={baseCurrency} />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyTrendChart currency={baseCurrency} />
          </CardContent>
        </Card>
      </div>

      {/* Budget progress */}
      {data?.budget_summaries && data.budget_summaries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Budget Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.budget_summaries.map(({ budget, spent, remaining, percentage }) => (
              <div key={budget.id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">
                    {(budget.category as { name: string } | null)?.name ?? 'Overall'}
                  </span>
                  <span className="text-muted-foreground">
                    {fmt(spent)} / {fmt(budget.limit_amount)}
                  </span>
                </div>
                <Progress
                  value={percentage}
                  className={percentage >= 100 ? '[&>div]:bg-red-500' : percentage >= 80 ? '[&>div]:bg-amber-500' : ''}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{percentage.toFixed(0)}% used</span>
                  <span className={percentage >= 100 ? 'text-red-500' : ''}>
                    {remaining > 0 ? `${fmt(remaining)} left` : 'Over budget!'}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent expenses */}
      {data?.recent_expenses && data.recent_expenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.recent_expenses.map((expense) => (
                <div key={expense.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">
                      {(expense.category as { icon: string } | null)?.icon ?? '📦'}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{expense.title}</p>
                      <p className="text-xs text-muted-foreground">{expense.expense_date}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{fmt(expense.amount)}</p>
                    {expense.is_recurring && (
                      <Badge variant="secondary" className="text-xs">recurring</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upcoming recurring */}
      {data?.upcoming_recurring && data.upcoming_recurring.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Upcoming Recurring (7 days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.upcoming_recurring.map((tmpl) => (
                <div key={tmpl.id} className="flex items-center justify-between py-1 border-b last:border-0">
                  <div>
                    <p className="text-sm font-medium">{tmpl.title}</p>
                    <p className="text-xs text-muted-foreground">Due: {tmpl.next_due_date}</p>
                  </div>
                  <p className="text-sm font-semibold">
                    {formatAmount(tmpl.amount, tmpl.currency)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
