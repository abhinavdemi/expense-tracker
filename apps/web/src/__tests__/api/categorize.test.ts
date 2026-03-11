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
  })),
}))

// ── smartCategorize mock ─────────────────────────────────────────────────────
const { mockSmartCategorize } = vi.hoisted(() => ({
  mockSmartCategorize: vi.fn(),
}))

vi.mock('@expense-tracker/shared', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@expense-tracker/shared')>()
  return { ...actual, smartCategorize: mockSmartCategorize }
})

import { POST } from '@/app/api/categorize/route'

const USER_ID = 'user-uuid-1'

// Hardcoded default IDs from the route file
const DEFAULT_IDS: Record<string, string> = {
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

describe('POST /api/categorize', () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_ID } } })
    mockFrom.mockReset()
    mockSmartCategorize.mockReset()
    mockSmartCategorize.mockResolvedValue('food_dining')
  })

  // ── Auth ────────────────────────────────────────────────────────────────────

  it('returns 401 when not authenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } })
    const res = await POST(makeJsonRequest('http://localhost/api/categorize', { title: 'Coffee' }) as never)
    expect(res.status).toBe(401)
    expect(await res.json()).toMatchObject({ error: 'Unauthorized' })
  })

  // ── Validation ────────────────────────────────────────────────────────────

  it('returns 400 when title is missing', async () => {
    const res = await POST(makeJsonRequest('http://localhost/api/categorize', {}) as never)
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: 'title is required' })
  })

  // ── Category resolution ───────────────────────────────────────────────────

  it('returns category_id from DB when user has a custom category with matching slug', async () => {
    mockSmartCategorize.mockResolvedValueOnce('food_dining')
    mockFrom.mockReturnValueOnce(
      makeQueryChain({ data: [{ id: 'my-custom-food-id', slug: 'food_dining' }], error: null })
    )

    const res = await POST(makeJsonRequest('http://localhost/api/categorize', { title: 'Lunch' }) as never)
    const body = await res.json()
    expect(body).toEqual({ slug: 'food_dining', category_id: 'my-custom-food-id' })
  })

  it('falls back to hardcoded UUID when DB returns empty array', async () => {
    mockSmartCategorize.mockResolvedValueOnce('food_dining')
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: [], error: null }))

    const res = await POST(makeJsonRequest('http://localhost/api/categorize', { title: 'Coffee' }) as never)
    const body = await res.json()
    expect(body).toEqual({ slug: 'food_dining', category_id: DEFAULT_IDS.food_dining })
  })

  it('falls back to hardcoded UUID when DB returns null data', async () => {
    mockSmartCategorize.mockResolvedValueOnce('transport')
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))

    const res = await POST(makeJsonRequest('http://localhost/api/categorize', { title: 'Uber ride' }) as never)
    const body = await res.json()
    expect(body).toEqual({ slug: 'transport', category_id: DEFAULT_IDS.transport })
  })

  it('falls back to "others" UUID for a slug not in the hardcoded map', async () => {
    mockSmartCategorize.mockResolvedValueOnce('unknown_slug' as never)
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: [], error: null }))

    const res = await POST(makeJsonRequest('http://localhost/api/categorize', { title: 'Mystery expense' }) as never)
    const body = await res.json()
    expect(body.category_id).toBe(DEFAULT_IDS.others)
  })

  // ── All default categories ────────────────────────────────────────────────

  it.each(Object.entries(DEFAULT_IDS))(
    'maps slug "%s" to hardcoded default UUID %s',
    async (slug, expectedId) => {
      mockSmartCategorize.mockResolvedValueOnce(slug as never)
      mockFrom.mockReturnValueOnce(makeQueryChain({ data: [], error: null }))

      const res = await POST(makeJsonRequest('http://localhost/api/categorize', { title: 'Test' }) as never)
      const body = await res.json()
      expect(body.slug).toBe(slug)
      expect(body.category_id).toBe(expectedId)
    }
  )

  // ── smartCategorize integration ───────────────────────────────────────────

  it('passes title and description to smartCategorize', async () => {
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: [], error: null }))

    await POST(makeJsonRequest('http://localhost/api/categorize', {
      title: 'Netflix',
      description: 'Monthly streaming subscription',
    }) as never)

    expect(mockSmartCategorize).toHaveBeenCalledWith(
      'Netflix',
      'Monthly streaming subscription',
      undefined // process.env.ANTHROPIC_API_KEY is undefined in test environment
    )
  })
})
