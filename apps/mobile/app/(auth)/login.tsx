import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleMagicLink = async () => {
    if (!email) { Alert.alert('Enter your email'); return }
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: 'expense-tracker://callback' } })
    if (error) Alert.alert('Error', error.message)
    else setSent(true)
    setLoading(false)
  }

  const handleDemoLogin = async () => {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email: 'demo@expensetracker.dev', password: 'Demo@1234!' })
    if (error) Alert.alert('Error', error.message)
    setLoading(false)
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>💰</Text>
        <Text style={styles.title}>Expense Tracker</Text>
        <Text style={styles.subtitle}>Smart AI-powered expense tracking</Text>

        {sent ? (
          <View style={styles.sentBox}>
            <Text style={styles.sentText}>✉️ Check {email} for your magic link!</Text>
          </View>
        ) : (
          <>
            <TextInput
              style={styles.input}
              placeholder="your@email.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.btn} onPress={handleMagicLink} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send Magic Link</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.demoBtn} onPress={handleDemoLogin} disabled={loading}>
              <Text style={styles.demoBtnText}>🧪 Try Demo Account</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EFF6FF' },
  content: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  logo: { fontSize: 56, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center', color: '#1E293B' },
  subtitle: { fontSize: 14, textAlign: 'center', color: '#64748B', marginBottom: 8 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  btn: { backgroundColor: '#2563EB', borderRadius: 10, padding: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  demoBtn: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  demoBtnText: { color: '#475569', fontWeight: '600', fontSize: 16 },
  sentBox: { backgroundColor: '#DBEAFE', borderRadius: 10, padding: 16 },
  sentText: { color: '#1D4ED8', textAlign: 'center', fontSize: 15 },
})
