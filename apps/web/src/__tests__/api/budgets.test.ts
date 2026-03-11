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

import { POST } from '@/app/api/budgets/route'

const USER_ID = 'user-uuid-1'
const CATEGORY_ID = 'cat-uuid-food'

describe('POST /api/budgets', () => {
  beforeEach(() => {
    mockGetUser.mockResolvedValue({ data: { user: { id: USER_ID } } })
    mockFrom.mockReset()
  })

  // ── Auth ──────────────────────────────────────────────────────────────────

  it('returns 401 when not authenticated', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } })
    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      month: '2026-03', limit_amount: 500,
    }) as never)
    expect(res.status).toBe(401)
    expect(await res.json()).toMatchObject({ error: 'Unauthorized' })
  })

  // ── Validation ────────────────────────────────────────────────────────────

  it('returns 400 when month is missing', async () => {
    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      limit_amount: 500,
    }) as never)
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: 'month and limit_amount required' })
  })

  it('returns 400 when limit_amount is missing', async () => {
    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      month: '2026-03',
    }) as never)
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ error: 'month and limit_amount required' })
  })

  // ── Category budget upsert ────────────────────────────────────────────────

  it('upserts category budget and returns the saved record', async () => {
    const saved = { id: 'b1', user_id: USER_ID, category_id: CATEGORY_ID, month: '2026-03', limit_amount: 300 }
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: saved, error: null }))

    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      category_id: CATEGORY_ID, month: '2026-03', limit_amount: 300,
    }) as never)

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body).toMatchObject({ id: 'b1', limit_amount: 300 })

    // Verify upsert was called (first from() call)
    const chain = mockFrom.mock.results[0].value
    expect(chain.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: USER_ID,
        category_id: CATEGORY_ID,
        month: '2026-03',
        limit_amount: 300,
      }),
      { onConflict: 'user_id,category_id,month' }
    )
  })

  it('forwards Supabase error for category budget', async () => {
    mockFrom.mockReturnValueOnce(
      makeQueryChain({ data: null, error: { message: 'DB error' } })
    )
    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      category_id: CATEGORY_ID, month: '2026-03', limit_amount: 100,
    }) as never)
    expect(res.status).toBe(500)
    expect(await res.json()).toMatchObject({ error: 'DB error' })
  })

  // ── Overall budget (no category_id) — manual upsert ──────────────────────

  it('inserts overall budget when none exists for that month', async () => {
    const saved = { id: 'b2', user_id: USER_ID, category_id: null, month: '2026-03', limit_amount: 2000 }
    // select query returns no existing budget
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: null }))
    // insert returns the new record
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: saved, error: null }))

    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      month: '2026-03', limit_amount: 2000,
    }) as never)

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body).toMatchObject({ id: 'b2', category_id: null, limit_amount: 2000 })

    // Verify: first from() was the select (maybeSingle), second was insert
    const selectChain = mockFrom.mock.results[0].value
    expect(selectChain.is).toHaveBeenCalledWith('category_id', null)
    expect(selectChain.maybeSingle).toHaveBeenCalled()

    const insertChain = mockFrom.mock.results[1].value
    expect(insertChain.insert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: USER_ID, category_id: null, month: '2026-03', limit_amount: 2000 })
    )
  })

  it('updates overall budget when one already exists for that month', async () => {
    const existing = { id: 'b-existing' }
    const updated = { id: 'b-existing', user_id: USER_ID, category_id: null, month: '2026-03', limit_amount: 2500 }
    // select returns existing
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: existing, error: null }))
    // update returns updated record
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: updated, error: null }))

    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      month: '2026-03', limit_amount: 2500,
    }) as never)

    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body).toMatchObject({ id: 'b-existing', limit_amount: 2500 })

    // Verify: second from() was update with the existing ID
    const updateChain = mockFrom.mock.results[1].value
    expect(updateChain.update).toHaveBeenCalledWith(
      expect.objectContaining({ limit_amount: 2500 })
    )
    expect(updateChain.eq).toHaveBeenCalledWith('id', 'b-existing')
  })

  it('forwards Supabase error when overall budget update fails', async () => {
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: { id: 'b1' }, error: null }))
    mockFrom.mockReturnValueOnce(makeQueryChain({ data: null, error: { message: 'Update failed' } }))

    const res = await POST(makeJsonRequest('http://localhost/api/budgets', {
      month: '2026-03', limit_amount: 1000,
    }) as never)
    expect(res.status).toBe(500)
    expect(await res.json()).toMatchObject({ error: 'Update failed' })
  })
})
