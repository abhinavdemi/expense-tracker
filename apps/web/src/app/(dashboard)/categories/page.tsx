'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface Category {
  id: string
  name: string
  slug: string
  icon: string
  color: string
  is_default: boolean
  user_id: string | null
}

const PRESET_COLORS = ['#F97316', '#3B82F6', '#EC4899', '#8B5CF6', '#10B981', '#F59E0B', '#6366F1', '#14B8A6', '#84CC16', '#94A3B8']

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', slug: '', icon: '📦', color: '#6366F1' })
  const [saving, setSaving] = useState(false)

  const load = () => fetch('/api/categories').then((r) => r.json()).then((d) => Array.isArray(d) && setCategories(d))
  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.name.trim() || !form.slug.trim()) { toast.error('Name and slug required'); return }
    setSaving(true)
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (res.ok) { toast.success('Category created'); setShowAdd(false); setForm({ name: '', slug: '', icon: '📦', color: '#6366F1' }); load() }
    else { const e = await res.json(); toast.error(e.error ?? 'Failed') }
    setSaving(false)
  }

  const defaults = categories.filter((c) => c.is_default)
  const customs = categories.filter((c) => !c.is_default)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-muted-foreground">Manage expense categories</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Custom Category
        </Button>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3">DEFAULT CATEGORIES</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {defaults.map((cat) => (
            <div key={cat.id} className="flex items-center gap-2 p-3 rounded-lg border bg-card">
              <span className="text-2xl">{cat.icon}</span>
              <div>
                <p className="text-sm font-medium">{cat.name}</p>
                <p className="text-xs text-muted-foreground">{cat.slug}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {customs.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">CUSTOM CATEGORIES</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {customs.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border bg-card group">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{cat.icon}</span>
                  <div>
                    <p className="text-sm font-medium">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.slug}</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Custom Category</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input placeholder="e.g. Pets" value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '_') })) }} />
            </div>
            <div className="space-y-1">
              <Label>Slug (identifier)</Label>
              <Input placeholder="e.g. pets" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Icon (emoji)</Label>
              <Input placeholder="🐾" value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((color) => (
                  <button key={color} type="button" onClick={() => setForm((f) => ({ ...f, color }))}
                    className={`w-7 h-7 rounded-full border-2 ${form.color === color ? 'scale-125 border-foreground' : 'border-transparent'}`}
                    style={{ backgroundColor: color }} />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
