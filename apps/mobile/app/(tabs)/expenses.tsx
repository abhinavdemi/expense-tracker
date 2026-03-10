import { useEffect, useState } from 'react'
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'
import { formatAmount } from '@expense-tracker/shared'

interface Expense {
  id: string
  title: string
  amount: number
  expense_date: string
  category: { name: string; icon: string } | null
}

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [baseCurrency, setBaseCurrency] = useState('USD')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [expRes, profRes] = await Promise.all([
        supabase.from('expenses').select('id, title, amount, expense_date, category:categories(name, icon)').eq('user_id', user.id).order('expense_date', { ascending: false }).limit(50),
        supabase.from('users').select('base_currency').eq('id', user.id).single(),
      ])

      setExpenses((expRes.data as Expense[]) ?? [])
      setBaseCurrency(profRes.data?.base_currency ?? 'USD')
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2563EB" />

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={expenses}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: e }) => (
          <View style={styles.row}>
            <Text style={styles.icon}>{e.category?.icon ?? '📦'}</Text>
            <View style={styles.info}>
              <Text style={styles.title}>{e.title}</Text>
              <Text style={styles.sub}>{e.category?.name ?? 'Uncategorized'} • {e.expense_date}</Text>
            </View>
            <Text style={styles.amount}>{formatAmount(e.amount, baseCurrency)}</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No expenses yet!</Text>}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  list: { padding: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, padding: 12, gap: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  icon: { fontSize: 24 },
  info: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  sub: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  amount: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  empty: { textAlign: 'center', color: '#94A3B8', marginTop: 40 },
})
