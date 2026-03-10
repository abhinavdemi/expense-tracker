'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@expense-tracker/shared'

export function createSupabaseBrowserClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
