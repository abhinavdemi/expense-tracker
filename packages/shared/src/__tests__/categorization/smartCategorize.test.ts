import { describe, it, expect, vi, beforeEach } from 'vitest'

// Must be declared before imports due to vi.mock hoisting
vi.mock('../../categorization/claude', () => ({
  categorizeWithClaude: vi.fn().mockResolvedValue('others'),
  parseReceiptWithClaude: vi.fn(),
}))

import { smartCategorize } from '../../categorization'
import { categorizeWithClaude } from '../../categorization/claude'

describe('smartCategorize', () => {
  beforeEach(() => {
    // mockReset clears both the call history AND any queued mockResolvedValueOnce values,
    // preventing state leaking between tests.
    vi.mocked(categorizeWithClaude).mockReset()
    vi.mocked(categorizeWithClaude).mockResolvedValue('others')
  })

  it('returns rule-based result without calling Claude when rules match', async () => {
    const result = await smartCategorize('Starbucks coffee')
    expect(result).toBe('food_dining')
    expect(categorizeWithClaude).not.toHaveBeenCalled()
  })

  it('calls Claude when rules return null', async () => {
    vi.mocked(categorizeWithClaude).mockResolvedValueOnce('shopping')
    const result = await smartCategorize('XYZ 99999 completely unrecognizable')
    expect(result).toBe('shopping')
    expect(categorizeWithClaude).toHaveBeenCalledOnce()
    expect(categorizeWithClaude).toHaveBeenCalledWith(
      'XYZ 99999 completely unrecognizable',
      undefined,
      undefined
    )
  })

  it('passes description to Claude when rules return null', async () => {
    // Use inputs that truly do not match any rule keywords or merchants
    vi.mocked(categorizeWithClaude).mockResolvedValueOnce('education')
    const result = await smartCategorize('Blorp ZZZZZ', 'abstract foobar 9999', 'test-key')
    expect(result).toBe('education')
    expect(categorizeWithClaude).toHaveBeenCalledWith(
      'Blorp ZZZZZ',
      'abstract foobar 9999',
      'test-key'
    )
  })

  it('passes apiKey to Claude', async () => {
    vi.mocked(categorizeWithClaude).mockResolvedValueOnce('health')
    await smartCategorize('Unknown expense', undefined, 'my-api-key')
    expect(categorizeWithClaude).toHaveBeenCalledWith('Unknown expense', undefined, 'my-api-key')
  })

  it('returns Claude result when rules do not match', async () => {
    vi.mocked(categorizeWithClaude).mockResolvedValueOnce('travel')
    const result = await smartCategorize('QWERTY12345')
    expect(result).toBe('travel')
  })

  it('rule match takes priority — Claude not called even if description is unrecognizable', async () => {
    // Title clearly matches a rule
    const result = await smartCategorize('Netflix subscription', 'something unrecognizable xyz')
    expect(result).toBe('entertainment')
    expect(categorizeWithClaude).not.toHaveBeenCalled()
  })
})
