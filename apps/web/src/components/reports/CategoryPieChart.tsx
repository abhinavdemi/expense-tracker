'use client'

import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts'
import { formatAmount } from '@expense-tracker/shared'
import type { CategorySpend } from '@expense-tracker/shared'

interface Props {
  data: CategorySpend[]
  currency: string
}

export function CategoryPieChart({ data, currency }: Props) {
  const chartData = data.slice(0, 8).map((d) => ({
    name: `${d.category_icon} ${d.category_name}`,
    value: d.total,
    color: d.category_color,
    percentage: d.percentage,
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="45%"
          innerRadius={55}
          outerRadius={90}
          paddingAngle={3}
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number) => [formatAmount(value, currency), 'Spent']}
          labelStyle={{ fontWeight: 600 }}
        />
        <Legend
          layout="vertical"
          align="right"
          verticalAlign="middle"
          formatter={(value, entry) => {
            const d = entry as { payload: { percentage: number } }
            return <span className="text-xs">{value} ({d.payload?.percentage?.toFixed(0)}%)</span>
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
