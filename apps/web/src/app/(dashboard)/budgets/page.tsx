'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { formatAmount } from '@expense-tracker/shared'
import { toast } from 'sonner'

interface BudgetSummary {
  budget: { id: string; category_id: string | null; month: string; limit_amount: number; category?: { name: string; icon: string } | null }
  spent: number
  remaining: number
  percentage: number
}

export default function BudgetsPage() {
  const [summaries, setSummaries] = useState<BudgetSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [categories, setCategories] = useState<{ id: string; name: string; icon: string }[]>([])
  const [currency, setCurrency] = useState('USD')
  const [form, setForm] = useState({ category_id: '', month: new Date().toISOString().slice(0, 7), limit_amount: '' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [sumRes, catRes, profRes] = await Promise.all([
      fetch(`/api/budgets?month=${form.month}`),
      fetch('/api/categories'),
      fetch('/api/profile'),
    ])
    if (sumRes.ok) setSummaries(await sumRes.json())
    if (catRes.ok) setCategories(await catRes.json())
    if (profRes.ok) setCurrency((await profRes.json()).base_currency ?? 'USD')
    setLoading(false)
  }, [form.month])

  useEffect(() => { load() }, [load])

  const handleSave = async () => {
    if (!form.limit_amount) { toast.error('Enter a budget amount'); return }
    setSaving(true)
    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category_id: form.category_id || null,
        month: form.month,
        limit_amount: Number(form.limit_amount),
      }),
    })
    if (res.ok) {
      toast.success('Budget saved')
      setShowAdd(false)
      setForm((f) => ({ ...f, category_id: '', limit_amount: '' }))
      load()
    } else {
      const e = await res.json()
      toast.error(e.error ?? 'Failed to save budget')
    }
    setSaving(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Budgets</h1>
          <p className="text-muted-foreground">Track your spending limits</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Set Budget
        </Button>
      </div>

      {/* Month selector */}
      <div className="flex items-center gap-2">
        <Label className="shrink-0">Month:</Label>
        <Input
          type="month"
          value={form.month}
          onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))}
          className="w-40"
        />
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Loading…</div>
      ) : summaries.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          No budgets set for this month. Create one to track your spending!
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {summaries.map(({ budget, spent, remaining, percentage }) => (
            <Card key={budget.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">
                    {budget.category
                      ? `${budget.category.icon} ${budget.category.name}`
                      : '💰 Overall Budget'}
                  </CardTitle>
                  <span className={`text-xs font-medium ${
                    percentage >= 100 ? 'text-red-500' : percentage >= 80 ? 'text-amber-500' : 'text-green-600'
                  }`}>
                    {percentage.toFixed(0)}%
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Progress
                  value={percentage}
                  className={
                    percentage >= 100
                      ? '[&>div]:bg-red-500'
                      : percentage >= 80
                      ? '[&>div]:bg-amber-500'
                      : '[&>div]:bg-green-500'
                  }
                />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">
                    Spent: <strong>{formatAmount(spent, currency)}</strong>
                  </span>
                  <span className="text-muted-foreground">
                    Limit: <strong>{formatAmount(budget.limit_amount, currency)}</strong>
                  </span>
                </div>
                <p className={`text-xs ${remaining <= 0 ? 'text-red-500 font-medium' : 'text-muted-foreground'}`}>
                  {remaining > 0 ? `${formatAmount(remaining, currency)} remaining` : `Over budget by ${formatAmount(Math.abs(remaining), currency)}`}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Budget</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Category (leave empty for overall)</Label>
              <Select value={form.category_id} onValueChange={(v) => setForm((f) => ({ ...f, category_id: v === 'overall' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Overall budget" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="overall">💰 Overall Budget</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Month</Label>
              <Input type="month" value={form.month} onChange={(e) => setForm((f) => ({ ...f, month: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Budget Limit ({currency})</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="500.00"
                value={form.limit_amount}
                onChange={(e) => setForm((f) => ({ ...f, limit_amount: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>Save Budget</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
