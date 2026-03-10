import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { fetchExchangeRate, nextDueDate, toDateString } from '@expense-tracker/shared'

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const page = Number(searchParams.get('page') ?? 1)
  const perPage = Number(searchParams.get('per_page') ?? 20)
  const start = (page - 1) * perPage
  const end = start + perPage - 1

  let query = supabase
    .from('expenses')
    .select(`
      *,
      category:categories(*),
      tags:expense_tags(tag:tags(*))
    `, { count: 'exact' })
    .eq('user_id', user.id)
    .order('expense_date', { ascending: false })
    .range(start, end)

  // Apply filters
  const startDate = searchParams.get('start_date')
  const endDate = searchParams.get('end_date')
  const categoryIds = searchParams.getAll('category_id')
  const search = searchParams.get('search')
  const minAmount = searchParams.get('min_amount')
  const maxAmount = searchParams.get('max_amount')

  if (startDate) query = query.gte('expense_date', startDate)
  if (endDate) query = query.lte('expense_date', endDate)
  if (categoryIds.length > 0) query = query.in('category_id', categoryIds)
  if (minAmount) query = query.gte('amount', Number(minAmount))
  if (maxAmount) query = query.lte('amount', Number(maxAmount))
  if (search) query = query.ilike('title', `%${search}%`)

  const { data, count, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Flatten tags
  const expenses = data?.map((e) => ({
    ...e,
    tags: (e.tags as { tag: unknown }[])?.map((t) => t.tag) ?? [],
  }))

  return NextResponse.json({
    data: expenses,
    count,
    page,
    per_page: perPage,
    total_pages: Math.ceil((count ?? 0) / perPage),
  })
}

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Get user base currency
  const { data: profile } = await supabase
    .from('users')
    .select('base_currency')
    .eq('id', user.id)
    .single()

  const baseCurrency = profile?.base_currency ?? 'USD'

  // Parse body (could be form data or JSON)
  let body: Record<string, string | string[]>
  const contentType = req.headers.get('content-type') ?? ''
  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData()
    body = {}
    formData.forEach((value, key) => {
      if (key === 'tag_ids[]') {
        const arr = (body['tag_ids'] as string[]) ?? []
        arr.push(value as string)
        body['tag_ids'] = arr
      } else {
        body[key] = value as string
      }
    })
  } else {
    body = await req.json()
  }

  const {
    title,
    description,
    original_amount,
    original_currency,
    category_id,
    expense_date,
    tag_ids,
    is_recurring,
    recurring_frequency,
  } = body as {
    title: string
    description?: string
    original_amount: string
    original_currency: string
    category_id: string
    expense_date: string
    tag_ids?: string[]
    is_recurring?: string
    recurring_frequency?: string
  }

  const origAmount = Number(original_amount)
  const currency = original_currency ?? baseCurrency

  // Get exchange rate
  const rate = await fetchExchangeRate(currency, baseCurrency)
  const amount = origAmount * rate

  // Handle receipt upload
  let receipt_url: string | null = null
  const contentTypeStr = req.headers.get('content-type') ?? ''
  if (contentTypeStr.includes('multipart/form-data')) {
    const formData = await req.clone().formData().catch(() => null)
    const receiptFile = formData?.get('receipt') as File | null
    if (receiptFile && receiptFile.size > 0) {
      const ext = receiptFile.name.split('.').pop() ?? 'jpg'
      const path = `receipts/${user.id}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(path, receiptFile, { contentType: receiptFile.type })
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(path)
        receipt_url = urlData.publicUrl
      }
    }
  }

  // Create recurring template if needed
  let recurring_template_id: string | null = null
  const isRec = is_recurring === 'true' || is_recurring === true as unknown
  if (isRec && recurring_frequency) {
    const { data: template } = await supabase
      .from('recurring_templates')
      .insert({
        user_id: user.id,
        title: title as string,
        description: description as string | undefined,
        amount: origAmount,
        currency,
        category_id: category_id as string,
        recurring_config: { frequency: recurring_frequency, start_date: expense_date, auto_create: true },
        next_due_date: nextDueDate(expense_date as string, recurring_frequency as string),
        is_active: true,
      })
      .select()
      .single()
    recurring_template_id = template?.id ?? null
  }

  // Insert expense
  const { data: expense, error } = await supabase
    .from('expenses')
    .insert({
      user_id: user.id,
      title: title as string,
      description: (description as string) || null,
      amount,
      original_amount: origAmount,
      original_currency: currency,
      exchange_rate: rate,
      category_id: category_id as string,
      receipt_url,
      is_recurring: isRec,
      recurring_template_id,
      recurring_config: isRec ? { frequency: recurring_frequency } : null,
      expense_date: expense_date as string,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Attach tags
  const tagList = Array.isArray(tag_ids) ? tag_ids : []
  if (tagList.length > 0) {
    await supabase.from('expense_tags').insert(
      tagList.map((tag_id) => ({ expense_id: expense.id, tag_id }))
    )
  }

  // Check budget alerts
  await checkBudgetAlerts(supabase, user.id, category_id as string, expense_date as string)

  return NextResponse.json(expense, { status: 201 })
}

async function checkBudgetAlerts(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string,
  categoryId: string,
  expenseDate: string
) {
  const month = expenseDate.slice(0, 7)
  const { start, end } = {
    start: `${month}-01`,
    end: new Date(
      Number(month.split('-')[0]),
      Number(month.split('-')[1]),
      0
    ).toISOString().split('T')[0],
  }

  // Check category budget
  const { data: budget } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', userId)
    .eq('category_id', categoryId)
    .eq('month', month)
    .single()

  if (!budget) return

  const { data: spendData } = await supabase
    .from('expenses')
    .select('amount')
    .eq('user_id', userId)
    .eq('category_id', categoryId)
    .gte('expense_date', start)
    .lte('expense_date', end)

  const total = spendData?.reduce((sum, e) => sum + e.amount, 0) ?? 0
  const pct = (total / budget.limit_amount) * 100

  if (pct >= 100) {
    await supabase.from('notifications').insert({
      user_id: userId,
      type: 'budget_exceeded',
      title: 'Budget Exceeded',
      message: `You've exceeded your budget for this category (${pct.toFixed(0)}% used).`,
      data: { category_id: categoryId, month, spent: total, limit: budget.limit_amount },
    })
  } else if (pct >= 80) {
    await supabase.from('notifications').insert({
      user_id: userId,
      type: 'budget_warning',
      title: 'Budget Warning',
      message: `You've used ${pct.toFixed(0)}% of your category budget.`,
      data: { category_id: categoryId, month, spent: total, limit: budget.limit_amount },
    })
  }
}
