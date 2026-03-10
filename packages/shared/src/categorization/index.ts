import { categorizeByRules } from './rules'
import { categorizeWithClaude } from './claude'
import type { DefaultCategory } from '../types'

export { categorizeByRules } from './rules'
export { categorizeWithClaude, parseReceiptWithClaude } from './claude'

/**
 * Smart categorization: tries rule-based first, falls back to Claude API if uncertain.
 */
export async function smartCategorize(
  title: string,
  description?: string,
  apiKey?: string
): Promise<DefaultCategory> {
  const ruleResult = categorizeByRules(title, description)
  if (ruleResult) return ruleResult
  return categorizeWithClaude(title, description, apiKey)
}
