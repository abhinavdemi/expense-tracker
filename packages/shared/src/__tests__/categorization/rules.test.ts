import { describe, it, expect } from 'vitest'
import { categorizeByRules } from '../../categorization/rules'

describe('categorizeByRules', () => {
  describe('food_dining', () => {
    it('matches by merchant name (Starbucks)', () => {
      expect(categorizeByRules('Starbucks coffee')).toBe('food_dining')
    })

    it('matches by merchant name (McDonalds)', () => {
      expect(categorizeByRules('McDonalds')).toBe('food_dining')
    })

    it('matches by keyword (restaurant)', () => {
      expect(categorizeByRules('Lunch at the restaurant')).toBe('food_dining')
    })

    it('matches pizza keyword', () => {
      expect(categorizeByRules('Pizza order')).toBe('food_dining')
    })

    it('matches DoorDash delivery keyword', () => {
      expect(categorizeByRules('DoorDash order #12345')).toBe('food_dining')
    })

    it('matches Swiggy (India food delivery)', () => {
      expect(categorizeByRules('Swiggy food delivery')).toBe('food_dining')
    })
  })

  describe('transport', () => {
    it('matches Uber ride', () => {
      expect(categorizeByRules('Uber ride downtown')).toBe('transport')
    })

    it('matches Shell gas station', () => {
      expect(categorizeByRules('Shell gas station fill')).toBe('transport')
    })

    it('matches parking keyword', () => {
      expect(categorizeByRules('Street parking fee')).toBe('transport')
    })

    it('matches Lyft ride', () => {
      expect(categorizeByRules('Lyft trip')).toBe('transport')
    })
  })

  describe('shopping', () => {
    it('matches Amazon purchase', () => {
      expect(categorizeByRules('Amazon purchase')).toBe('shopping')
    })

    it('matches Best Buy merchant', () => {
      expect(categorizeByRules('Best Buy electronics')).toBe('shopping')
    })

    it('matches clothing keyword', () => {
      expect(categorizeByRules('clothing store purchase')).toBe('shopping')
    })
  })

  describe('entertainment', () => {
    it('matches Netflix subscription', () => {
      expect(categorizeByRules('Netflix monthly subscription')).toBe('entertainment')
    })

    it('matches Spotify', () => {
      expect(categorizeByRules('Spotify premium')).toBe('entertainment')
    })

    it('matches AMC movie ticket', () => {
      expect(categorizeByRules('AMC movie ticket')).toBe('entertainment')
    })
  })

  describe('health', () => {
    it('matches CVS pharmacy merchant', () => {
      expect(categorizeByRules('CVS pharmacy')).toBe('health')
    })

    it('matches doctor keyword', () => {
      expect(categorizeByRules('Doctor appointment fee')).toBe('health')
    })

    it('matches dental visit', () => {
      expect(categorizeByRules('Dental checkup')).toBe('health')
    })
  })

  describe('utilities', () => {
    it('matches electricity bill', () => {
      expect(categorizeByRules('Electricity bill payment')).toBe('utilities')
    })

    it('matches Comcast internet', () => {
      expect(categorizeByRules('Comcast internet bill')).toBe('utilities')
    })

    it('matches phone bill (AT&T)', () => {
      expect(categorizeByRules('AT&T phone bill')).toBe('utilities')
    })
  })

  describe('housing', () => {
    it('matches rent keyword', () => {
      // Avoid 'payment' — it scores 3 for utilities and would tie with housing
      expect(categorizeByRules('Monthly rent')).toBe('housing')
    })

    it('matches mortgage keyword', () => {
      expect(categorizeByRules('Mortgage')).toBe('housing')
    })
  })

  describe('travel', () => {
    it('matches Airbnb stay', () => {
      expect(categorizeByRules('Airbnb stay for vacation')).toBe('travel')
    })

    it('matches Delta flight ticket', () => {
      expect(categorizeByRules('Delta Airlines flight ticket')).toBe('travel')
    })

    it('matches hotel keyword', () => {
      expect(categorizeByRules('Marriott hotel booking')).toBe('travel')
    })
  })

  describe('education', () => {
    it('matches Udemy course', () => {
      expect(categorizeByRules('Udemy course purchase')).toBe('education')
    })

    it('matches tuition keyword', () => {
      expect(categorizeByRules('University tuition payment')).toBe('education')
    })
  })

  describe('income', () => {
    it('matches salary deposit', () => {
      expect(categorizeByRules('Salary deposit')).toBe('income')
    })

    it('matches freelance payment', () => {
      expect(categorizeByRules('Freelance invoice paid')).toBe('income')
    })

    it('matches payroll', () => {
      expect(categorizeByRules('Monthly payroll')).toBe('income')
    })
  })

  describe('edge cases', () => {
    it('returns null for completely unrecognizable input', () => {
      expect(categorizeByRules('XYZ 99999 ABCDEF')).toBeNull()
    })

    it('returns null for partial substring match below threshold (score 1)', () => {
      // 'transportation' partially contains 'transport' but not at word boundary → score 1, below 3
      expect(categorizeByRules('transportation fee')).toBeNull()
    })

    it('uses description to improve categorization', () => {
      expect(categorizeByRules('Payment', 'Netflix monthly subscription')).toBe('entertainment')
    })

    it('is case-insensitive', () => {
      expect(categorizeByRules('STARBUCKS COFFEE')).toBe('food_dining')
    })

    it('returns highest-scoring category when multiple match', () => {
      // 'Uber eats food delivery' should score higher for food than transport
      // (merchant 'ubereats' = food_dining keyword; 'uber' = transport keyword)
      // food_dining gets: 'ubereats' keyword (word boundary ~3) + 'food' (3) + 'delivery' (3) = high
      // transport gets: 'uber' (word boundary? in 'uber eats' yes = 3) = 3
      // food should win
      const result = categorizeByRules('Uber Eats food delivery')
      expect(result).toBe('food_dining')
    })

    it('returns null for empty string', () => {
      expect(categorizeByRules('')).toBeNull()
    })
  })
})
