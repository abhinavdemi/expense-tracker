import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '@/lib/supabase'

export default function SettingsScreen() {
  const [profile, setProfile] = useState<{ email: string; full_name: string | null; base_currency: string } | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('users').select('*').eq('id', user.id).single()
      if (data) setProfile({ email: data.email, full_name: data.full_name, base_currency: data.base_currency })
    }
    load()
  }, [])

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ])
  }

  if (!profile) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2563EB" />

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.content}>
        <View style={styles.profileCard}>
          <Text style={styles.name}>{profile.full_name ?? 'User'}</Text>
          <Text style={styles.email}>{profile.email}</Text>
          <Text style={styles.currency}>Base Currency: {profile.base_currency}</Text>
        </View>

        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 16 },
  profileCard: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  name: { fontSize: 20, fontWeight: '700', color: '#1E293B' },
  email: { fontSize: 14, color: '#64748B', marginTop: 4 },
  currency: { fontSize: 14, color: '#64748B', marginTop: 8 },
  signOutBtn: { backgroundColor: '#FEE2E2', borderRadius: 10, padding: 14, alignItems: 'center' },
  signOutText: { color: '#DC2626', fontWeight: '600', fontSize: 16 },
})
