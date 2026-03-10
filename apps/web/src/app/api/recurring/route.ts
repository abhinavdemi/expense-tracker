import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { nextDueDate, isDue, fetchExchangeRate } from '@expense-tracker/shared'

export async function GET() {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('recurring_templates')
    .select('*, category:categories(*)')
    .eq('user_id', user.id)
    .order('next_due_date')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { title, description, amount, currency, category_id, frequency, start_date } = body

  const { data, error } = await supabase
    .from('recurring_templates')
    .insert({
      user_id: user.id,
      title,
      description,
      amount,
      currency: currency ?? 'USD',
      category_id,
      recurring_config: { frequency, start_date, auto_create: true },
      next_due_date: start_date,
      is_active: true,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}

/**
 * Trigger recurring expense auto-generation (called by cron/webhook).
 * POST /api/recurring/process
 */
export async function PUT() {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const today = new Date().toISOString().split('T')[0]

  const { data: templates } = await supabase
    .from('recurring_templates')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .lte('next_due_date', today)

  const created: string[] = []
  const { data: profile } = await supabase
    .from('users')
    .select('base_currency')
    .eq('id', user.id)
    .single()
  const baseCurrency = profile?.base_currency ?? 'USD'

  for (const tmpl of templates ?? []) {
    const config = tmpl.recurring_config as { frequency: string; auto_create?: boolean }
    if (!config.auto_create) continue

    const rate = await fetchExchangeRate(tmpl.currency, baseCurrency)

    const { data: expense } = await supabase
      .from('expenses')
      .insert({
        user_id: user.id,
        title: tmpl.title,
        description: tmpl.description,
        amount: tmpl.amount * rate,
        original_amount: tmpl.amount,
        original_currency: tmpl.currency,
        exchange_rate: rate,
        category_id: tmpl.category_id,
        is_recurring: true,
        recurring_template_id: tmpl.id,
        recurring_config: config,
        expense_date: tmpl.next_due_date,
      })
      .select()
      .single()

    if (expense) {
      created.push(expense.id)
      // Advance next_due_date
      await supabase
        .from('recurring_templates')
        .update({ next_due_date: nextDueDate(tmpl.next_due_date, config.frequency) })
        .eq('id', tmpl.id)
    }
  }

  return NextResponse.json({ created: created.length, ids: created })
}
