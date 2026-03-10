import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { smartCategorize } from '@expense-tracker/shared'

const CATEGORY_SLUG_TO_ID: Record<string, string> = {
  food_dining:   '10000000-0000-0000-0000-000000000001',
  transport:     '10000000-0000-0000-0000-000000000002',
  shopping:      '10000000-0000-0000-0000-000000000003',
  entertainment: '10000000-0000-0000-0000-000000000004',
  health:        '10000000-0000-0000-0000-000000000005',
  utilities:     '10000000-0000-0000-0000-000000000006',
  housing:       '10000000-0000-0000-0000-000000000007',
  travel:        '10000000-0000-0000-0000-000000000008',
  education:     '10000000-0000-0000-0000-000000000009',
  income:        '10000000-0000-0000-0000-000000000010',
  others:        '10000000-0000-0000-0000-000000000011',
}

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { title, description } = await req.json()
  if (!title) return NextResponse.json({ error: 'title is required' }, { status: 400 })

  const slug = await smartCategorize(title, description, process.env.ANTHROPIC_API_KEY)

  // Try to find a user custom category with this slug first, then default
  const { data: categories } = await supabase
    .from('categories')
    .select('id, slug')
    .or(`user_id.eq.${user.id},user_id.is.null`)
    .eq('slug', slug)
    .limit(1)

  const category_id = categories?.[0]?.id ?? CATEGORY_SLUG_TO_ID[slug] ?? CATEGORY_SLUG_TO_ID['others']

  return NextResponse.json({ slug, category_id })
}
