import { useEffect, useState } from 'react'
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'
import { formatAmount, currentMonth, monthBounds } from '@expense-tracker/shared'

interface DashboardData {
  totalThisMonth: number
  totalLastMonth: number
  topCategory: string
  baseCurrency: string
  recentExpenses: { id: string; title: string; amount: number; expense_date: string; category: { name: string; icon: string } | null }[]
}

export default function DashboardScreen() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase.from('users').select('base_currency').eq('id', user.id).single()
      const baseCurrency = profile?.base_currency ?? 'USD'

      const month = currentMonth()
      const { start, end } = monthBounds(month)
      const [y, m] = month.split('-').map(Number)
      const prevMonth = new Date(y, m - 2, 1).toISOString().slice(0, 7)
      const prevBounds = monthBounds(prevMonth)

      const [curr, prev, recent] = await Promise.all([
        supabase.from('expenses').select('amount, category_id').eq('user_id', user.id).gte('expense_date', start).lte('expense_date', end),
        supabase.from('expenses').select('amount').eq('user_id', user.id).gte('expense_date', prevBounds.start).lte('expense_date', prevBounds.end),
        supabase.from('expenses').select('id, title, amount, expense_date, category:categories(name, icon)').eq('user_id', user.id).order('expense_date', { ascending: false }).limit(5),
      ])

      setData({
        totalThisMonth: curr.data?.reduce((s, e) => s + e.amount, 0) ?? 0,
        totalLastMonth: prev.data?.reduce((s, e) => s + e.amount, 0) ?? 0,
        topCategory: '',
        baseCurrency,
        recentExpenses: (recent.data ?? []) as DashboardData['recentExpenses'],
      })
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2563EB" />

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Summary */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>This Month</Text>
          <Text style={styles.amount}>{formatAmount(data?.totalThisMonth ?? 0, data?.baseCurrency ?? 'USD')}</Text>
          <Text style={styles.sub}>vs {formatAmount(data?.totalLastMonth ?? 0, data?.baseCurrency ?? 'USD')} last month</Text>
        </View>

        {/* Recent Expenses */}
        <Text style={styles.sectionTitle}>Recent Expenses</Text>
        {data?.recentExpenses.map((e) => (
          <View key={e.id} style={styles.expenseRow}>
            <Text style={styles.expenseIcon}>{e.category?.icon ?? '📦'}</Text>
            <View style={styles.expenseInfo}>
              <Text style={styles.expenseTitle}>{e.title}</Text>
              <Text style={styles.expenseDate}>{e.expense_date}</Text>
            </View>
            <Text style={styles.expenseAmount}>{formatAmount(e.amount, data?.baseCurrency ?? 'USD')}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  cardLabel: { fontSize: 13, color: '#64748B', marginBottom: 4 },
  amount: { fontSize: 32, fontWeight: '700', color: '#1E293B' },
  sub: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1E293B', marginTop: 8 },
  expenseRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 12, gap: 12 },
  expenseIcon: { fontSize: 24 },
  expenseInfo: { flex: 1 },
  expenseTitle: { fontSize: 14, fontWeight: '500', color: '#1E293B' },
  expenseDate: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  expenseAmount: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
})
