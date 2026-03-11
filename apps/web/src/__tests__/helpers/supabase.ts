import { vi } from 'vitest'

/**
 * Creates a chainable mock Supabase query builder.
 * All filter/modifier methods return the same object (chainable).
 * The object is also thenable so it can be directly awaited without .single().
 */
export function makeQueryChain(terminalResult: unknown) {
  const self: Record<string, unknown> = {}

  const chainMethods = [
    'select', 'eq', 'neq', 'gte', 'lte', 'in', 'is', 'ilike', 'or', 'not',
    'order', 'range', 'limit', 'upsert', 'insert', 'update', 'delete',
  ]
  chainMethods.forEach((method) => {
    self[method] = vi.fn().mockImplementation(() => self)
  })

  // Terminal methods that resolve the query
  self.single = vi.fn().mockResolvedValue(terminalResult)
  self.maybeSingle = vi.fn().mockResolvedValue(terminalResult)

  // Make the chain thenable so it can be directly awaited (e.g. for select without .single())
  self.then = (
    onFulfilled?: ((v: unknown) => unknown) | null,
    onRejected?: ((e: unknown) => unknown) | null
  ) => Promise.resolve(terminalResult).then(onFulfilled ?? undefined, onRejected ?? undefined)

  return self
}

/** Minimal mock request that satisfies Next.js App Router handler expectations. */
export function makeJsonRequest(
  url: string,
  body: Record<string, unknown>,
  method = 'POST'
) {
  return {
    method,
    headers: {
      get: (key: string) =>
        key.toLowerCase() === 'content-type' ? 'application/json' : null,
    },
    nextUrl: { searchParams: new URLSearchParams(new URL(url).search) },
    json: async () => body,
    formData: async () => new FormData(),
    clone: () => ({ formData: async () => null }),
  }
}

export function makeGetRequest(url: string) {
  return {
    method: 'GET',
    headers: { get: () => null },
    nextUrl: { searchParams: new URLSearchParams(new URL(url).search) },
    json: async () => ({}),
    formData: async () => new FormData(),
    clone: () => ({ formData: async () => null }),
  }
}
