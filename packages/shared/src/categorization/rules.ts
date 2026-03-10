import type { DefaultCategory } from '../types'

interface CategoryRule {
  category: DefaultCategory
  keywords: string[]
  merchants: string[]
}

const RULES: CategoryRule[] = [
  {
    category: 'food_dining',
    keywords: [
      'restaurant', 'cafe', 'coffee', 'pizza', 'burger', 'sushi', 'taco', 'lunch', 'dinner',
      'breakfast', 'brunch', 'food', 'dining', 'eat', 'meal', 'snack', 'bakery', 'deli',
      'sandwich', 'noodle', 'ramen', 'curry', 'kebab', 'bar', 'pub', 'bistro', 'grill',
      'kitchen', 'eatery', 'takeout', 'takeaway', 'delivery', 'doordash', 'ubereats',
      'grubhub', 'seamless', 'postmates', 'zomato', 'swiggy',
    ],
    merchants: [
      'mcdonalds', 'starbucks', 'subway', 'chipotle', 'dominos', 'pizza hut', 'kfc',
      'taco bell', 'dunkin', 'panda express', 'chick-fil-a', 'wendy', 'burger king',
      'five guys', 'shake shack', 'panera', 'olive garden', 'applebees',
    ],
  },
  {
    category: 'transport',
    keywords: [
      'uber', 'lyft', 'taxi', 'cab', 'bus', 'train', 'metro', 'subway', 'transit',
      'parking', 'toll', 'gas', 'petrol', 'fuel', 'gasoline', 'car', 'vehicle',
      'auto', 'motorcycle', 'bike', 'scooter', 'rideshare', 'carpool', 'ferry',
      'tram', 'monorail', 'commute', 'transport', 'travel card',
    ],
    merchants: [
      'uber', 'lyft', 'grab', 'ola', 'rapido', 'shell', 'chevron', 'bp', 'exxon',
      'mobil', 'sunoco', 'costco gas',
    ],
  },
  {
    category: 'shopping',
    keywords: [
      'amazon', 'walmart', 'target', 'mall', 'store', 'shop', 'buy', 'purchase',
      'online', 'ecommerce', 'clothing', 'apparel', 'shoes', 'accessories', 'jewelry',
      'electronics', 'gadget', 'furniture', 'appliance', 'hardware', 'gift',
      'department', 'boutique', 'market',
    ],
    merchants: [
      'amazon', 'walmart', 'target', 'costco', 'bestbuy', 'best buy', 'ikea',
      'home depot', 'lowes', 'zara', 'h&m', 'uniqlo', 'gap', 'nike', 'adidas',
      'ebay', 'etsy', 'shopify', 'flipkart', 'myntra',
    ],
  },
  {
    category: 'entertainment',
    keywords: [
      'netflix', 'spotify', 'movie', 'cinema', 'theater', 'theatre', 'concert',
      'show', 'event', 'ticket', 'game', 'gaming', 'subscription', 'streaming',
      'music', 'video', 'disney', 'hulu', 'hbo', 'prime', 'youtube', 'twitch',
      'arcade', 'bowling', 'golf', 'sports', 'gym membership', 'fitness',
    ],
    merchants: [
      'netflix', 'spotify', 'apple music', 'disney+', 'hulu', 'hbo', 'amazon prime',
      'youtube premium', 'steam', 'xbox', 'playstation', 'nintendo', 'amc',
      'regal', 'cinemark',
    ],
  },
  {
    category: 'health',
    keywords: [
      'doctor', 'hospital', 'clinic', 'pharmacy', 'medicine', 'medical', 'dental',
      'dentist', 'vision', 'optician', 'glasses', 'prescription', 'drug', 'lab',
      'test', 'health', 'wellness', 'therapy', 'physio', 'massage', 'spa',
      'vitamin', 'supplement', 'insurance health',
    ],
    merchants: [
      'cvs', 'walgreens', 'rite aid', 'duane reade', 'boots', 'chemist',
    ],
  },
  {
    category: 'utilities',
    keywords: [
      'electricity', 'electric', 'water', 'gas', 'utility', 'utilities', 'internet',
      'broadband', 'wifi', 'phone', 'mobile', 'cell', 'cable', 'tv', 'telephone',
      'bill', 'payment', 'service',
    ],
    merchants: [
      'att', 'at&t', 'verizon', 't-mobile', 'sprint', 'comcast', 'xfinity',
      'spectrum', 'cox', 'pg&e', 'con ed', 'duke energy',
    ],
  },
  {
    category: 'housing',
    keywords: [
      'rent', 'mortgage', 'lease', 'apartment', 'house', 'home', 'condo', 'property',
      'maintenance', 'repair', 'cleaning', 'laundry', 'hoa', 'insurance home',
      'renter', 'landlord',
    ],
    merchants: [],
  },
  {
    category: 'travel',
    keywords: [
      'hotel', 'motel', 'airbnb', 'hostel', 'resort', 'flight', 'airline', 'airport',
      'vacation', 'holiday', 'trip', 'cruise', 'booking', 'travel', 'tour', 'visa',
      'passport', 'luggage', 'baggage',
    ],
    merchants: [
      'airbnb', 'booking.com', 'expedia', 'hotels.com', 'marriott', 'hilton',
      'hyatt', 'united', 'delta', 'american airlines', 'southwest', 'jetblue',
      'spirit', 'frontier', 'ryanair', 'easyjet',
    ],
  },
  {
    category: 'education',
    keywords: [
      'school', 'university', 'college', 'course', 'class', 'tuition', 'book',
      'textbook', 'study', 'education', 'training', 'certification', 'udemy',
      'coursera', 'pluralsight', 'skillshare', 'learning', 'workshop', 'seminar',
      'conference', 'library',
    ],
    merchants: [
      'udemy', 'coursera', 'skillshare', 'linkedin learning', 'pluralsight',
      'khan academy', 'chegg', 'amazon books',
    ],
  },
  {
    category: 'income',
    keywords: [
      'salary', 'paycheck', 'payroll', 'income', 'wage', 'bonus', 'dividend',
      'interest', 'refund', 'cashback', 'reward', 'freelance', 'invoice paid',
      'transfer in', 'deposit',
    ],
    merchants: [],
  },
]

/**
 * Rule-based categorization using keyword and merchant matching.
 * Returns the best matching category slug or null.
 */
export function categorizeByRules(title: string, description?: string): DefaultCategory | null {
  const text = `${title} ${description ?? ''}`.toLowerCase().trim()
  const scores: Record<string, number> = {}

  for (const rule of RULES) {
    let score = 0

    for (const keyword of rule.keywords) {
      if (text.includes(keyword)) {
        // Exact word boundary match scores higher
        const wordBoundary = new RegExp(`\\b${keyword}\\b`, 'i')
        score += wordBoundary.test(text) ? 3 : 1
      }
    }

    for (const merchant of rule.merchants) {
      if (text.includes(merchant)) {
        score += 5 // merchant match is stronger signal
      }
    }

    if (score > 0) scores[rule.category] = score
  }

  if (Object.keys(scores).length === 0) return null

  const best = Object.entries(scores).sort(([, a], [, b]) => b - a)[0]
  return best[1] >= 3 ? (best[0] as DefaultCategory) : null
}
