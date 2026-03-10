import Anthropic from '@anthropic-ai/sdk'
import type { DefaultCategory } from '../types'

const DEFAULT_CATEGORIES: DefaultCategory[] = [
  'food_dining',
  'transport',
  'shopping',
  'entertainment',
  'health',
  'utilities',
  'housing',
  'travel',
  'education',
  'income',
  'others',
]

/**
 * Use Claude API to categorize an expense when rule-based matching fails or scores low.
 * Returns the best matching default category slug.
 */
export async function categorizeWithClaude(
  title: string,
  description?: string,
  apiKey?: string
): Promise<DefaultCategory> {
  const client = new Anthropic({ apiKey: apiKey ?? process.env.ANTHROPIC_API_KEY })

  const prompt = `You are an expense categorization assistant. Given an expense title and optional description, classify it into exactly one of these categories:

Categories:
- food_dining: Restaurants, cafes, groceries, food delivery, bars
- transport: Uber, taxi, bus, train, fuel, parking, car services
- shopping: Clothing, electronics, online shopping, retail stores
- entertainment: Netflix, movies, concerts, games, subscriptions, sports
- health: Doctor, pharmacy, gym, dental, medical, wellness
- utilities: Electricity, water, internet, phone bills, cable
- housing: Rent, mortgage, home maintenance, cleaning services
- travel: Hotels, flights, vacation, Airbnb, travel bookings
- education: Courses, books, tuition, training, certifications
- income: Salary, refunds, cashback, money received
- others: Anything that doesn't fit above categories

Expense title: "${title}"
${description ? `Description: "${description}"` : ''}

Respond with ONLY the category slug (e.g., "food_dining"). No explanation.`

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 20,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = response.content[0].type === 'text' ? response.content[0].text.trim().toLowerCase() : 'others'
    const matched = DEFAULT_CATEGORIES.find((c) => c === text)
    return matched ?? 'others'
  } catch (err) {
    console.warn('Claude categorization failed, defaulting to others:', err)
    return 'others'
  }
}

/**
 * Use Claude Vision to extract expense data from a receipt image (base64 encoded).
 */
export async function parseReceiptWithClaude(
  imageBase64: string,
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp',
  apiKey?: string
): Promise<{
  merchant?: string
  amount?: number
  currency?: string
  date?: string
  line_items?: Array<{ description: string; amount: number }>
  raw_text?: string
}> {
  const client = new Anthropic({ apiKey: apiKey ?? process.env.ANTHROPIC_API_KEY })

  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: imageBase64 },
          },
          {
            type: 'text',
            text: `Extract expense information from this receipt. Return a JSON object with these fields (omit fields you can't find):
{
  "merchant": "store/restaurant name",
  "amount": total amount as number,
  "currency": "USD" or other 3-letter code,
  "date": "YYYY-MM-DD",
  "line_items": [{"description": "item name", "amount": 9.99}],
  "raw_text": "full receipt text"
}
Return ONLY the JSON object, no explanation.`,
          },
        ],
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '{}'
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    return jsonMatch ? JSON.parse(jsonMatch[0]) : {}
  } catch {
    return { raw_text: text }
  }
}
