import { Tabs } from 'expo-router'

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#94A3B8',
        headerShown: true,
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: () => null }} />
      <Tabs.Screen name="expenses" options={{ title: 'Expenses', tabBarIcon: () => null }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarIcon: () => null }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports', tabBarIcon: () => null }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: () => null }} />
    </Tabs>
  )
}
