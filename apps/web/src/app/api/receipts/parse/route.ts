import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { parseReceiptWithClaude } from '@expense-tracker/shared'

export async function POST(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const receiptFile = formData.get('receipt') as File | null
  if (!receiptFile) return NextResponse.json({ error: 'No receipt file' }, { status: 400 })

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(receiptFile.type)) {
    return NextResponse.json({ error: 'Unsupported image type' }, { status: 400 })
  }

  const bytes = await receiptFile.arrayBuffer()
  const base64 = Buffer.from(bytes).toString('base64')

  const result = await parseReceiptWithClaude(
    base64,
    receiptFile.type as 'image/jpeg' | 'image/png' | 'image/webp',
    process.env.ANTHROPIC_API_KEY
  )

  return NextResponse.json(result)
}
