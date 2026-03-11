import { describe, it, expect, vi, beforeEach } from 'vitest'
import { makeJsonRequest, makeQueryChain } from '../helpers/supabase'

// ── Supabase mock ────────────────────────────────────────────────────────────
const { mockGetUser, mockFrom } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(() => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
    storage: {
      from: vi.fn().mockReturnValue({
        upload: vi.fn().mockResolvedValue({ error: null }),
        getPublicUrl: vi.fn().mockReturnValue({ data: { publicUrl: '' } }),
      }),
    },
  })),
}))

// ── Shared utilities mock ─────────────────────────────────────────────────────
const { mockFetchExchangeRate } = vi.hoisted(() => ({
  mockFetchExchangeRate: vi.fn().mockResolvedValue(1),
}))

vi.mock('@expense-tracker/shared', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@expense-tracker/shared')>()
  return { ...actual, fetchExchangeRate: mockFetchExchangeRate }
})

import { POST } from '@/app/api/expenses/route'

const USER_ID = 'user-uuid-1'
const CATEGORY_ID = 'cat-uuid-food'

const BASE_EXPENSE_BODY = {
  title: 'Lunch',
  original_amount: '25',
  original_currency: 'USD',
  category_id: CATEGORY_ID,
  expense_date: '2026-03-11',
}

/** Sets up the from() mock sequence for a basic expense POST (no recurring, no tags). */
function setupBasicExpensePost({
  budgetData = null as unknown,
  spendData = [] as { amount: number }[],
} = {}) {
  // 1. users → base_currency
  mockFrom.mockReturnValueOnce(makeQueryChain({ data: { base_currency: 'USD' }, error: null }))
  // 2. expenses → insert new expense
  mockFrom.mockReturnValueOnce(
    makeQueryChain({ data: { id: 'exp-1', title: 'Lunch', amount: 25, user_id: USER_ID }, error: null })
  )
  // 3. budgets → category budget for alerts
  mockFrom.mockReturnValueOnce(makeQueryChain({ data: budgetData, error: null }))
  // 4. expenses → spend for the category/month (only reached if budget exists)
  if (budgetData) {
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: spendData, error: null }))
  }
}

describe('POST /api/expenses', () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_ID } } })
    mockFrom.mockReset()
    mockFetchExchangeRate.mockResolvedValue(1)
  })

  // ── Auth ────────────────────────────────────────────────────────────────────

  it('returns 401 when not authenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } })
    const res = await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)
    expect(res.status).toBe(401)
  })

  // ── Basic expense creation ──────────────────────────────────────────────────

  it('creates expense and returns 201', async () => {
    setupBasicExpensePost()
    const res = await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body).toMatchObject({ id: 'exp-1', title: 'Lunch' })
  })

  it('applies exchange rate to convert original amount to base currency', async () => {
    mockFetchExchangeRate.mockResolvedValueOnce(83.5) // 1 USD = 83.5 INR
    setupBasicExpensePost()

    await POST(makeJsonRequest('http://localhost/api/expenses', {
      ...BASE_EXPENSE_BODY,
      original_currency: 'INR',
      original_amount: '1000',
    }) as never)

    // Verify expense was inserted with converted amount: 1000 * 83.5 = 83500
    const expenseChain = mockFrom.mock.results[1].value
    expect(expenseChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 83500,
        original_amount: 1000,
        original_currency: 'INR',
        exchange_rate: 83.5,
      })
    )
  })

  it('forwards Supabase error when expense insert fails', async () => {
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: { base_currency: 'USD' }, error: null }))
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: { message: 'Insert failed' } }))

    const res = await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)
    expect(res.status).toBe(500)
    expect(await res.json()).toMatchObject({ error: 'Insert failed' })
  })
})

describe('POST /api/expenses – budget alerts (checkBudgetAlerts)', () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_ID } } })
    mockFrom.mockReset()
    mockFetchExchangeRate.mockResolvedValue(1)
  })

  it('sends no notification when no budget is set for the category', async () => {
    // budget query returns null → checkBudgetAlerts returns early
    setupBasicExpensePost({ budgetData: null })

    const res = await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)
    expect(res.status).toBe(201)

    // Notifications table should never be called
    const calledTables = mockFrom.mock.calls.map(([t]) => t)
    expect(calledTables).not.toContain('notifications')
  })

  it('sends no notification when spending is below 80%', async () => {
    // budget: 100, spent: 70 → 70% → no alert
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 100 },
      spendData: [{ amount: 70 }],
    })

    const res = await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)
    expect(res.status).toBe(201)

    const calledTables = mockFrom.mock.calls.map(([t]) => t)
    expect(calledTables).not.toContain('notifications')
  })

  it('sends budget_warning notification at exactly 80% spend', async () => {
    // budget: 100, spent: 80 → 80% → budget_warning
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 100 },
      spendData: [{ amount: 80 }],
    })
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null })) // notifications insert

    await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)

    const notifChain = mockFrom.mock.results[4].value // 5th from() call
    expect(notifChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'budget_warning', user_id: USER_ID })
    )
  })

  it('sends budget_warning notification at 85% spend', async () => {
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 100 },
      spendData: [{ amount: 85 }],
    })
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))

    await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)

    const notifChain = mockFrom.mock.results[4].value
    expect(notifChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'budget_warning' })
    )
  })

  it('sends budget_exceeded notification at exactly 100% spend', async () => {
    // budget: 100, spent: 100 → 100% → budget_exceeded
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 100 },
      spendData: [{ amount: 100 }],
    })
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))

    await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)

    const notifChain = mockFrom.mock.results[4].value
    expect(notifChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'budget_exceeded', user_id: USER_ID })
    )
  })

  it('sends budget_exceeded notification when spending exceeds 100%', async () => {
    // budget: 100, spent: 150 → 150% → budget_exceeded
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 100 },
      spendData: [{ amount: 150 }],
    })
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))

    await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)

    const notifChain = mockFrom.mock.results[4].value
    expect(notifChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'budget_exceeded' })
    )
  })

  it('notification data contains correct spend percentage message', async () => {
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 200 },
      spendData: [{ amount: 180 }], // 90%
    })
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))

    await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)

    const notifChain = mockFrom.mock.results[4].value
    expect(notifChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'budget_warning',
        message: expect.stringContaining('90%'),
        data: expect.objectContaining({
          spent: 180,
          limit: 200,
          category_id: CATEGORY_ID,
          month: '2026-03',
        }),
      })
    )
  })

  it('accumulates spend across multiple expenses', async () => {
    // Two previous expenses totaling 90% of budget
    setupBasicExpensePost({
      budgetData: { id: 'b1', limit_amount: 100 },
      spendData: [{ amount: 50 }, { amount: 40 }], // total: 90
    })
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))

    await POST(makeJsonRequest('http://localhost/api/expenses', BASE_EXPENSE_BODY) as never)

    const notifChain = mockFrom.mock.results[4].value
    expect(notifChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'budget_warning' })
    )
  })
})
