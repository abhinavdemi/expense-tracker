import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { lastNMonths, monthBounds, monthLabel } from '@expense-tracker/shared'

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const months = Number(req.nextUrl.searchParams.get('months') ?? 6)
  const monthList = lastNMonths(months).reverse()

  const { start } = monthBounds(monthList[0])
  const { end } = monthBounds(monthList[monthList.length - 1])

  const { data: expenses } = await supabase
    .from('expenses')
    .select('amount, expense_date, category_id, category:categories(name, color)')
    .eq('user_id', user.id)
    .gte('expense_date', start)
    .lte('expense_date', end)

  // Group by month
  const trendMap: Record<string, { month: string; label: string; total: number; by_category: Record<string, number> }> = {}
  for (const m of monthList) {
    trendMap[m] = { month: m, label: monthLabel(m), total: 0, by_category: {} }
  }

  for (const e of expenses ?? []) {
    const m = e.expense_date.slice(0, 7)
    if (!trendMap[m]) continue
    trendMap[m].total += e.amount
    const catName = (e.category as { name: string } | null)?.name ?? 'Others'
    trendMap[m].by_category[catName] = (trendMap[m].by_category[catName] ?? 0) + e.amount
  }

  return NextResponse.json(Object.values(trendMap))
}
