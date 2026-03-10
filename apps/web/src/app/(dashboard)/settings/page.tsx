'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SUPPORTED_CURRENCIES } from '@expense-tracker/shared'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

export default function SettingsPage() {
  const [profile, setProfile] = useState<{
    full_name: string; base_currency: string; monthly_budget: number | null; email: string
  } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/profile').then((r) => r.json()).then(setProfile)
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setSaving(true)
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: profile.full_name,
        base_currency: profile.base_currency,
        monthly_budget: profile.monthly_budget,
      }),
    })
    if (res.ok) toast.success('Settings saved!')
    else toast.error('Failed to save settings')
    setSaving(false)
  }

  if (!profile) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences</p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Email</Label>
              <Input value={profile.email} disabled className="bg-muted" />
            </div>
            <div className="space-y-1">
              <Label>Display Name</Label>
              <Input
                value={profile.full_name ?? ''}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                placeholder="Your name"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Currency & Budget</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Base Currency</Label>
              <Select
                value={profile.base_currency}
                onValueChange={(v) => setProfile({ ...profile, base_currency: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.code} — {c.name} ({c.symbol})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">All amounts are converted to this currency for display.</p>
            </div>
            <div className="space-y-1">
              <Label>Monthly Budget ({profile.base_currency})</Label>
              <Input
                type="number"
                step="0.01"
                value={profile.monthly_budget ?? ''}
                onChange={(e) => setProfile({ ...profile, monthly_budget: e.target.value ? Number(e.target.value) : null })}
                placeholder="e.g. 3000"
              />
              <p className="text-xs text-muted-foreground">Used for overall budget tracking on the dashboard.</p>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving} className="w-full">
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Settings
        </Button>
      </form>
    </div>
  )
}
