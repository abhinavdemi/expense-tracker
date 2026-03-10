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

const TAG_COLORS = ['#64748B', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#3B82F6', '#8B5CF6', '#EC4899']

export default function TagsPage() {
  const [tags, setTags] = useState<{ id: string; name: string; color: string }[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', color: '#64748B' })
  const [saving, setSaving] = useState(false)

  const load = () => fetch('/api/tags').then((r) => r.json()).then((data) => Array.isArray(data) && setTags(data))
  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.name.trim()) { toast.error('Tag name required'); return }
    setSaving(true)
    const res = await fetch('/api/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (res.ok) { toast.success('Tag created'); setShowAdd(false); setForm({ name: '', color: '#64748B' }); load() }
    else { const e = await res.json(); toast.error(e.error ?? 'Failed') }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this tag?')) return
    const res = await fetch(`/api/tags/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Tag deleted'); load() }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tags</h1>
          <p className="text-muted-foreground">Custom labels for your expenses</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Tag
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        {tags.map((tag) => (
          <div key={tag.id} className="flex items-center gap-1 group">
            <Badge variant="outline" style={{ borderColor: tag.color, color: tag.color }} className="text-sm px-3 py-1">
              {tag.name}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive"
              onClick={() => handleDelete(tag.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}
        {tags.length === 0 && (
          <p className="text-muted-foreground text-sm">No tags yet. Create some to organize your expenses!</p>
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Tag</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Tag Name</Label>
              <Input placeholder="e.g. Work, Personal, Vacation" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {TAG_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color }))}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${form.color === color ? 'scale-125 border-foreground' : 'border-transparent'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm">Preview:</span>
              <Badge variant="outline" style={{ borderColor: form.color, color: form.color }}>
                {form.name || 'Tag name'}
              </Badge>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving}>Create Tag</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
