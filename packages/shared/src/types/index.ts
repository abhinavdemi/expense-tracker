// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  base_currency: string
  monthly_budget: number | null
  created_at: string
  updated_at: string
}

// ─── Category ────────────────────────────────────────────────────────────────

export type DefaultCategory =
  | 'food_dining'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'utilities'
  | 'housing'
  | 'travel'
  | 'education'
  | 'income'
  | 'others'

export interface Category {
  id: string
  user_id: string | null // null = default system category
  name: string
  slug: DefaultCategory | string
  icon: string
  color: string
  is_default: boolean
  created_at: string
}

// ─── Tag ─────────────────────────────────────────────────────────────────────

export interface Tag {
  id: string
  user_id: string
  name: string
  color: string
  created_at: string
}

// ─── Expense ─────────────────────────────────────────────────────────────────

export type RecurringFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly'

export interface RecurringConfig {
  frequency: RecurringFrequency
  start_date: string
  end_date?: string | null
  auto_create: boolean
  day_of_month?: number | null // for monthly
  day_of_week?: number | null  // 0-6 for weekly
}

export interface Expense {
  id: string
  user_id: string
  title: string
  description: string | null
  amount: number            // in base currency
  original_amount: number   // in original currency
  original_currency: string
  exchange_rate: number
  category_id: string
  category?: Category
  tags?: Tag[]
  receipt_url: string | null
  receipt_ocr_data: ReceiptOCRData | null
  is_recurring: boolean
  recurring_template_id: string | null
  recurring_config: RecurringConfig | null
  expense_date: string
  created_at: string
  updated_at: string
}

export interface ReceiptOCRData {
  merchant?: string
  amount?: number
  currency?: string
  date?: string
  line_items?: Array<{ description: string; amount: number }>
  raw_text?: string
}

export interface ExpenseTag {
  expense_id: string
  tag_id: string
}

// ─── Recurring Template ───────────────────────────────────────────────────────

export interface RecurringTemplate {
  id: string
  user_id: string
  title: string
  description: string | null
  amount: number
  currency: string
  category_id: string
  category?: Category
  tags?: Tag[]
  recurring_config: RecurringConfig
  next_due_date: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Budget ───────────────────────────────────────────────────────────────────

export interface Budget {
  id: string
  user_id: string
  category_id: string | null // null = overall budget
  category?: Category
  month: string // YYYY-MM format
  limit_amount: number
  created_at: string
  updated_at: string
}

export interface BudgetSummary {
  budget: Budget
  spent: number
  remaining: number
  percentage: number
}

// ─── Notification ─────────────────────────────────────────────────────────────

export type NotificationType =
  | 'budget_warning'    // 80% reached
  | 'budget_exceeded'   // 100% reached
  | 'recurring_due'     // recurring expense due today
  | 'weekly_summary'    // weekly email digest
  | 'monthly_summary'   // monthly report ready

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  data: Record<string, unknown> | null
  is_read: boolean
  created_at: string
}

// ─── Reports / Analytics ─────────────────────────────────────────────────────

export interface CategorySpend {
  category_id: string
  category_name: string
  category_color: string
  category_icon: string
  total: number
  count: number
  percentage: number
}

export interface MonthlyTrend {
  month: string // YYYY-MM
  total: number
  by_category: Record<string, number>
}

export interface DashboardSummary {
  current_month_total: number
  previous_month_total: number
  change_percentage: number
  category_breakdown: CategorySpend[]
  recent_expenses: Expense[]
  budget_summaries: BudgetSummary[]
  upcoming_recurring: RecurringTemplate[]
}

// ─── Supported Currencies ─────────────────────────────────────────────────────

export interface Currency {
  code: string
  name: string
  symbol: string
}

// ─── API types ────────────────────────────────────────────────────────────────

export interface CreateExpenseInput {
  title: string
  description?: string
  original_amount: number
  original_currency: string
  category_id: string
  tag_ids?: string[]
  expense_date: string
  receipt_file?: File
  is_recurring?: boolean
  recurring_config?: RecurringConfig
}

export interface UpdateExpenseInput extends Partial<CreateExpenseInput> {
  id: string
}

export interface ExpenseFilters {
  start_date?: string
  end_date?: string
  category_ids?: string[]
  tag_ids?: string[]
  min_amount?: number
  max_amount?: number
  currency?: string
  search?: string
  is_recurring?: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  per_page: number
  total_pages: number
}
