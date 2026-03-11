import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  getCurrency,
  formatAmount,
  fetchExchangeRate,
  SUPPORTED_CURRENCIES,
} from '../../utils/currencies'

describe('SUPPORTED_CURRENCIES', () => {
  it('contains 20 currencies', () => {
    expect(SUPPORTED_CURRENCIES).toHaveLength(20)
  })

  it('includes major currencies', () => {
    const codes = SUPPORTED_CURRENCIES.map((c) => c.code)
    expect(codes).toContain('USD')
    expect(codes).toContain('EUR')
    expect(codes).toContain('GBP')
    expect(codes).toContain('INR')
    expect(codes).toContain('JPY')
  })

  it('each entry has code, name, and symbol', () => {
    for (const c of SUPPORTED_CURRENCIES) {
      expect(c.code).toBeTruthy()
      expect(c.name).toBeTruthy()
      expect(c.symbol).toBeTruthy()
    }
  })
})

describe('getCurrency', () => {
  it('returns USD details', () => {
    expect(getCurrency('USD')).toEqual({ code: 'USD', name: 'US Dollar', symbol: '$' })
  })

  it('returns EUR details', () => {
    expect(getCurrency('EUR')).toEqual({ code: 'EUR', name: 'Euro', symbol: '€' })
  })

  it('returns JPY details', () => {
    expect(getCurrency('JPY')).toEqual({ code: 'JPY', name: 'Japanese Yen', symbol: '¥' })
  })

  it('returns fallback object for unknown code', () => {
    expect(getCurrency('XYZ')).toEqual({ code: 'XYZ', name: 'XYZ', symbol: 'XYZ' })
  })

  it('returns fallback for empty string', () => {
    expect(getCurrency('')).toEqual({ code: '', name: '', symbol: '' })
  })
})

describe('formatAmount', () => {
  it('formats USD with 2 decimal places', () => {
    expect(formatAmount(100, 'USD')).toBe('$100.00')
  })

  it('formats EUR', () => {
    expect(formatAmount(50.5, 'EUR')).toBe('€50.50')
  })

  it('formats JPY with 0 decimal places', () => {
    expect(formatAmount(1500, 'JPY')).toBe('¥1,500')
  })

  it('formats KRW with 0 decimal places', () => {
    expect(formatAmount(10000, 'KRW')).toBe('₩10,000')
  })

  it('formats large USD amounts with comma separators', () => {
    expect(formatAmount(1234567.89, 'USD')).toBe('$1,234,567.89')
  })

  it('formats zero correctly', () => {
    expect(formatAmount(0, 'USD')).toBe('$0.00')
  })
})

describe('fetchExchangeRate', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns 1 when from equals to (no fetch)', async () => {
    const rate = await fetchExchangeRate('USD', 'USD')
    expect(rate).toBe(1)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('returns rate from API response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ rates: { EUR: 0.92 } }),
    } as Response)

    const rate = await fetchExchangeRate('USD', 'EUR')
    expect(rate).toBe(0.92)
    expect(fetch).toHaveBeenCalledWith('https://open.er-api.com/v6/latest/USD')
  })

  it('returns 1 as fallback when fetch throws', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error('Network error'))
    const rate = await fetchExchangeRate('USD', 'EUR')
    expect(rate).toBe(1)
  })

  it('returns 1 when target rate not in response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ rates: {} }),
    } as Response)
    const rate = await fetchExchangeRate('USD', 'XYZ')
    expect(rate).toBe(1)
  })

  it('returns 1 when API responds with non-ok status', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response)
    const rate = await fetchExchangeRate('USD', 'EUR')
    expect(rate).toBe(1)
  })

  it('fetches using the correct base currency URL', async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ rates: { USD: 1.1 } }),
    } as Response)

    await fetchExchangeRate('EUR', 'USD')
    expect(fetch).toHaveBeenCalledWith('https://open.er-api.com/v6/latest/EUR')
  })
})
