import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { currentMonth, monthBounds, lastNMonths } from '@expense-tracker/shared'

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const month = req.nextUrl.searchParams.get('month') ?? currentMonth()
  const { start, end } = monthBounds(month)

  // Previous month
  const [year, mon] = month.split('-').map(Number)
  const prevMonth = new Date(year, mon - 2, 1).toISOString().slice(0, 7)
  const prevBounds = monthBounds(prevMonth)

  const [currentExpenses, prevExpenses, categories, budgets, recentExpenses, recurringTemplates] =
    await Promise.all([
      supabase
        .from('expenses')
        .select('amount, category_id')
        .eq('user_id', user.id)
        .gte('expense_date', start)
        .lte('expense_date', end),
      supabase
        .from('expenses')
        .select('amount')
        .eq('user_id', user.id)
        .gte('expense_date', prevBounds.start)
        .lte('expense_date', prevBounds.end),
      supabase
        .from('categories')
        .select('*')
        .or(`user_id.eq.${user.id},user_id.is.null`),
      supabase
        .from('budgets')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .eq('month', month),
      supabase
        .from('expenses')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .order('expense_date', { ascending: false })
        .limit(5),
      supabase
        .from('recurring_templates')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .lte('next_due_date', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
        .order('next_due_date')
        .limit(5),
    ])

  const currentTotal = currentExpenses.data?.reduce((s, e) => s + e.amount, 0) ?? 0
  const prevTotal = prevExpenses.data?.reduce((s, e) => s + e.amount, 0) ?? 0
  const changePercent = prevTotal > 0 ? ((currentTotal - prevTotal) / prevTotal) * 100 : 0

  // Category breakdown
  const catMap = new Map((categories.data ?? []).map((c) => [c.id, c]))
  const spendByCategory: Record<string, number> = {}
  let countByCategory: Record<string, number> = {}
  for (const e of currentExpenses.data ?? []) {
    spendByCategory[e.category_id] = (spendByCategory[e.category_id] ?? 0) + e.amount
    countByCategory[e.category_id] = (countByCategory[e.category_id] ?? 0) + 1
  }
  const categoryBreakdown = Object.entries(spendByCategory)
    .map(([catId, total]) => {
      const cat = catMap.get(catId)
      return {
        category_id: catId,
        category_name: cat?.name ?? 'Unknown',
        category_color: cat?.color ?? '#94A3B8',
        category_icon: cat?.icon ?? '📦',
        total,
        count: countByCategory[catId] ?? 0,
        percentage: currentTotal > 0 ? (total / currentTotal) * 100 : 0,
      }
    })
    .sort((a, b) => b.total - a.total)

  // Budget summaries
  const budgetSummaries = (budgets.data ?? []).map((b) => {
    const spent = b.category_id
      ? (spendByCategory[b.category_id] ?? 0)
      : currentTotal
    const remaining = Math.max(0, b.limit_amount - spent)
    const percentage = Math.min(100, (spent / b.limit_amount) * 100)
    return { budget: b, spent, remaining, percentage }
  })

  return NextResponse.json({
    current_month_total: currentTotal,
    previous_month_total: prevTotal,
    change_percentage: changePercent,
    category_breakdown: categoryBreakdown,
    recent_expenses: recentExpenses.data ?? [],
    budget_summaries: budgetSummaries,
    upcoming_recurring: recurringTemplates.data ?? [],
  })
}
