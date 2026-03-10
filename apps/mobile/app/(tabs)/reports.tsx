import { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'
import { formatAmount, currentMonth, monthBounds } from '@expense-tracker/shared'

interface CategorySpend {
  name: string
  icon: string
  color: string
  total: number
  percentage: number
}

export default function ReportsScreen() {
  const [categories, setCategories] = useState<CategorySpend[]>([])
  const [total, setTotal] = useState(0)
  const [currency, setCurrency] = useState('USD')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase.from('users').select('base_currency').eq('id', user.id).single()
      const baseCurrency = profile?.base_currency ?? 'USD'
      setCurrency(baseCurrency)

      const month = currentMonth()
      const { start, end } = monthBounds(month)

      const [expRes, catRes] = await Promise.all([
        supabase.from('expenses').select('amount, category_id').eq('user_id', user.id).gte('expense_date', start).lte('expense_date', end),
        supabase.from('categories').select('id, name, icon, color').or(`user_id.eq.${user.id},user_id.is.null`),
      ])

      const catMap = new Map((catRes.data ?? []).map((c) => [c.id, c]))
      const spendMap: Record<string, number> = {}
      let tot = 0
      for (const e of expRes.data ?? []) {
        spendMap[e.category_id] = (spendMap[e.category_id] ?? 0) + e.amount
        tot += e.amount
      }
      setTotal(tot)

      const cats = Object.entries(spendMap).map(([catId, amount]) => {
        const cat = catMap.get(catId)
        return { name: cat?.name ?? 'Unknown', icon: cat?.icon ?? '📦', color: cat?.color ?? '#94A3B8', total: amount, percentage: tot > 0 ? (amount / tot) * 100 : 0 }
      }).sort((a, b) => b.total - a.total)

      setCategories(cats)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2563EB" />

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>This Month Total</Text>
          <Text style={styles.totalAmount}>{formatAmount(total, currency)}</Text>
        </View>

        <Text style={styles.sectionTitle}>By Category</Text>
        {categories.map((cat) => (
          <View key={cat.name} style={styles.catRow}>
            <Text style={styles.catIcon}>{cat.icon}</Text>
            <View style={styles.catInfo}>
              <View style={styles.catHeader}>
                <Text style={styles.catName}>{cat.name}</Text>
                <Text style={styles.catAmount}>{formatAmount(cat.total, currency)}</Text>
              </View>
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: `${cat.percentage}%`, backgroundColor: cat.color }]} />
              </View>
              <Text style={styles.catPct}>{cat.percentage.toFixed(1)}%</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 16, gap: 12 },
  totalCard: { backgroundColor: '#2563EB', borderRadius: 12, padding: 20 },
  totalLabel: { color: '#BFDBFE', fontSize: 13 },
  totalAmount: { color: '#fff', fontSize: 32, fontWeight: '700', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1E293B' },
  catRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 12, gap: 12 },
  catIcon: { fontSize: 24 },
  catInfo: { flex: 1 },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  catName: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  catAmount: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  progressBg: { height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  catPct: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
})
