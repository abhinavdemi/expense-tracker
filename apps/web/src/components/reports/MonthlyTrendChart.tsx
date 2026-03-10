'use client'

import { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatAmount } from '@expense-tracker/shared'

interface TrendData {
  month: string
  label: string
  total: number
  by_category: Record<string, number>
}

interface Props {
  currency: string
  months?: number
}

const COLORS = ['#2563EB', '#F97316', '#10B981', '#8B5CF6', '#EC4899', '#F59E0B']

export function MonthlyTrendChart({ currency, months = 6 }: Props) {
  const [data, setData] = useState<TrendData[]>([])

  useEffect(() => {
    fetch(`/api/reports/trends?months=${months}`)
      .then((r) => r.json())
      .then(setData)
  }, [months])

  if (data.length === 0) {
    return <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No data yet</div>
  }

  // Get unique category names across all months for lines
  const allCategories = Array.from(
    new Set(data.flatMap((d) => Object.keys(d.by_category)))
  ).slice(0, 5)

  const chartData = data.map((d) => ({
    name: d.label,
    Total: d.total,
    ...Object.fromEntries(allCategories.map((cat) => [cat, d.by_category[cat] ?? 0])),
  }))

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${currency === 'USD' ? '$' : ''}${v}`} />
        <Tooltip formatter={(v: number) => formatAmount(v, currency)} />
        <Legend />
        <Line type="monotone" dataKey="Total" stroke="#2563EB" strokeWidth={2} dot={false} />
        {allCategories.map((cat, i) => (
          <Line
            key={cat}
            type="monotone"
            dataKey={cat}
            stroke={COLORS[(i + 1) % COLORS.length]}
            strokeWidth={1.5}
            dot={false}
            strokeDasharray="4 2"
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
