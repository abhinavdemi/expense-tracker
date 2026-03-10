import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { currentMonth, monthBounds } from '@expense-tracker/shared'

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const month = req.nextUrl.searchParams.get('month') ?? currentMonth()
  const { start, end } = monthBounds(month)

  // Get budgets for the month
  const { data: budgets, error } = await supabase
    .from('budgets')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .eq('month', month)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Calculate actual spend per category
  const { data: expenses } = await supabase
    .from('expenses')
    .select('amount, category_id')
    .eq('user_id', user.id)
    .gte('expense_date', start)
    .lte('expense_date', end)

  const spendByCategory: Record<string, number> = {}
  let totalSpend = 0
  for (const e of expenses ?? []) {
    spendByCategory[e.category_id] = (spendByCategory[e.category_id] ?? 0) + e.amount
    totalSpend += e.amount
  }

  const summaries = budgets?.map((b) => {
    const spent = b.category_id ? (spendByCategory[b.category_id] ?? 0) : totalSpend
    const remaining = Math.max(0, b.limit_amount - spent)
    const percentage = Math.min(100, (spent / b.limit_amount) * 100)
    return { budget: b, spent, remaining, percentage }
  })

  return NextResponse.json(summaries)
}

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { category_id, month, limit_amount } = await req.json()
  if (!month || !limit_amount) {
    return NextResponse.json({ error: 'month and limit_amount required' }, { status: 400 })
  }

  let data, error

  if (category_id) {
    // Category budget: upsert using the standard unique constraint
    ;({ data, error } = await supabase
      .from('budgets')
      .upsert({
        user_id: user.id,
        category_id,
        month,
        limit_amount: Number(limit_amount),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,category_id,month' })
      .select()
      .single())
  } else {
    // Overall budget: partial unique index (category_id IS NULL) can't be used with PostgREST
    // onConflict, so we do a manual upsert.
    const { data: existing } = await supabase
      .from('budgets')
      .select('id')
      .eq('user_id', user.id)
      .eq('month', month)
      .is('category_id', null)
      .maybeSingle()

    if (existing) {
      ;({ data, error } = await supabase
        .from('budgets')
        .update({ limit_amount: Number(limit_amount), updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select()
        .single())
    } else {
      ;({ data, error } = await supabase
        .from('budgets')
        .insert({ user_id: user.id, category_id: null, month, limit_amount: Number(limit_amount) })
        .select()
        .single())
    }
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
