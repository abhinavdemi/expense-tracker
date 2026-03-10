import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'
import { fetchExchangeRate } from '@expense-tracker/shared'

export default function AddExpenseScreen() {
  const [form, setForm] = useState({
    title: '',
    amount: '',
    currency: 'USD',
    date: new Date().toISOString().split('T')[0],
    description: '',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.title || !form.amount) { Alert.alert('Title and amount are required'); return }
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase.from('users').select('base_currency').eq('id', user.id).single()
      const baseCurrency = profile?.base_currency ?? 'USD'

      const rate = await fetchExchangeRate(form.currency, baseCurrency)
      const amount = Number(form.amount) * rate

      // Auto-categorize (use 'others' as fallback for mobile)
      const category_id = '10000000-0000-0000-0000-000000000011'

      const { error } = await supabase.from('expenses').insert({
        user_id: user.id,
        title: form.title,
        description: form.description || null,
        amount,
        original_amount: Number(form.amount),
        original_currency: form.currency,
        exchange_rate: rate,
        category_id,
        expense_date: form.date,
      })

      if (error) Alert.alert('Error', error.message)
      else {
        Alert.alert('Success', 'Expense saved!')
        setForm({ title: '', amount: '', currency: 'USD', date: new Date().toISOString().split('T')[0], description: '' })
      }
    } finally {
      setSaving(false)
    }
  }

  const field = (label: string, key: keyof typeof form, opts?: { keyboardType?: 'numeric'; multiline?: boolean }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, opts?.multiline && styles.textarea]}
        value={form[key]}
        onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
        keyboardType={opts?.keyboardType}
        multiline={opts?.multiline}
        numberOfLines={opts?.multiline ? 3 : 1}
      />
    </View>
  )

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {field('Title *', 'title')}
        {field('Amount *', 'amount', { keyboardType: 'numeric' })}
        {field('Currency', 'currency')}
        {field('Date (YYYY-MM-DD)', 'date')}
        {field('Description', 'description', { multiline: true })}

        <TouchableOpacity style={styles.btn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Expense</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { padding: 16, gap: 4 },
  field: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 4 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 12, fontSize: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  btn: { backgroundColor: '#2563EB', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
})
