import type { Currency } from '../types'

export const SUPPORTED_CURRENCIES: Currency[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'Fr' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr' },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
]

export const CURRENCY_MAP = new Map(SUPPORTED_CURRENCIES.map((c) => [c.code, c]))

export function getCurrency(code: string): Currency {
  return CURRENCY_MAP.get(code) ?? { code, name: code, symbol: code }
}

export function formatAmount(amount: number, currencyCode: string): string {
  const currency = getCurrency(currencyCode)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: currencyCode === 'JPY' || currencyCode === 'KRW' ? 0 : 2,
    maximumFractionDigits: currencyCode === 'JPY' || currencyCode === 'KRW' ? 0 : 2,
  }).format(amount)
}

/**
 * Fetch live exchange rate from open.er-api.com (free, no key required for basic use).
 * Falls back to 1 if network fails.
 */
export async function fetchExchangeRate(from: string, to: string): Promise<number> {
  if (from === to) return 1
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${from}`)
    if (!res.ok) throw new Error('Exchange rate API failed')
    const data = await res.json()
    return data.rates?.[to] ?? 1
  } catch {
    console.warn(`Could not fetch exchange rate ${from}->${to}, using 1`)
    return 1
  }
}
