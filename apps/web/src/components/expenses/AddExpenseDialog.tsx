'use client'

import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Upload, Sparkles, X, Camera } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { SUPPORTED_CURRENCIES } from '@expense-tracker/shared'

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(500).optional(),
  original_amount: z.coerce.number().positive('Amount must be positive'),
  original_currency: z.string().min(3).max(3),
  category_id: z.string().uuid('Please select a category'),
  expense_date: z.string().min(1, 'Date is required'),
  tag_ids: z.array(z.string().uuid()).optional(),
  is_recurring: z.boolean().optional(),
  recurring_frequency: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface AddExpenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

interface Category {
  id: string
  name: string
  slug: string
  icon: string
  color: string
}

interface Tag {
  id: string
  name: string
  color: string
}

export function AddExpenseDialog({ open, onOpenChange, onSuccess }: AddExpenseDialogProps) {
  const [loading, setLoading] = useState(false)
  const [categorizing, setCategorizing] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const [ocrLoading, setOcrLoading] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      original_currency: 'USD',
      expense_date: new Date().toISOString().split('T')[0],
      is_recurring: false,
    },
  })

  const title = watch('title')
  const isRecurring = watch('is_recurring')

  // Load categories and tags when dialog opens
  const loadData = useCallback(async () => {
    const [catRes, tagRes] = await Promise.all([
      fetch('/api/categories'),
      fetch('/api/tags'),
    ])
    if (catRes.ok) setCategories(await catRes.json())
    if (tagRes.ok) setTags(await tagRes.json())
  }, [])

  const handleOpenChange = (open: boolean) => {
    if (open) loadData()
    else {
      reset()
      setSelectedTags([])
      setReceiptFile(null)
      setReceiptPreview(null)
    }
    onOpenChange(open)
  }

  // Auto-categorize on title blur
  const handleTitleBlur = async () => {
    if (!title || title.length < 3) return
    setCategorizing(true)
    try {
      const res = await fetch('/api/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description: watch('description') }),
      })
      if (res.ok) {
        const { category_id } = await res.json()
        if (category_id) setValue('category_id', category_id)
      }
    } finally {
      setCategorizing(false)
    }
  }

  // Handle receipt upload + OCR
  const handleReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setReceiptFile(file)
    const preview = URL.createObjectURL(file)
    setReceiptPreview(preview)

    // OCR parse
    setOcrLoading(true)
    try {
      const formData = new FormData()
      formData.append('receipt', file)
      const res = await fetch('/api/receipts/parse', { method: 'POST', body: formData })
      if (res.ok) {
        const data = await res.json()
        if (data.amount) setValue('original_amount', data.amount)
        if (data.currency) setValue('original_currency', data.currency)
        if (data.date) setValue('expense_date', data.date)
        if (data.merchant && !title) setValue('title', data.merchant)
        toast.success('Receipt parsed successfully!')
      }
    } catch {
      toast.error('Could not parse receipt')
    } finally {
      setOcrLoading(false)
    }
  }

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    )
  }

  const onSubmit = async (data: FormValues) => {
    setLoading(true)
    try {
      const formData = new FormData()
      Object.entries(data).forEach(([k, v]) => {
        if (v !== undefined && v !== null) formData.append(k, String(v))
      })
      selectedTags.forEach((t) => formData.append('tag_ids[]', t))
      if (receiptFile) formData.append('receipt', receiptFile)

      const res = await fetch('/api/expenses', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? 'Failed to save expense')
      }

      toast.success('Expense added successfully!')
      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Title */}
          <div className="space-y-1">
            <Label htmlFor="title">Title *</Label>
            <div className="relative">
              <Input
                id="title"
                placeholder="e.g. Lunch at Chipotle"
                {...register('title')}
                onBlur={handleTitleBlur}
              />
              {categorizing && (
                <div className="absolute right-2 top-2.5">
                  <Sparkles className="h-4 w-4 text-blue-500 animate-pulse" />
                </div>
              )}
            </div>
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          {/* Amount + Currency */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="amount">Amount *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                {...register('original_amount')}
              />
              {errors.original_amount && (
                <p className="text-xs text-destructive">{errors.original_amount.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="currency">Currency</Label>
              <Select
                defaultValue="USD"
                onValueChange={(v) => setValue('original_currency', v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.code} — {c.symbol}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date */}
          <div className="space-y-1">
            <Label htmlFor="expense_date">Date *</Label>
            <Input id="expense_date" type="date" {...register('expense_date')} />
            {errors.expense_date && (
              <p className="text-xs text-destructive">{errors.expense_date.message}</p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-1">
            <Label>Category *</Label>
            <Select onValueChange={(v) => setValue('category_id', v)}>
              <SelectTrigger>
                <SelectValue placeholder={categorizing ? 'Auto-detecting…' : 'Select category'} />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category_id && (
              <p className="text-xs text-destructive">{errors.category_id.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Optional notes..."
              rows={2}
              {...register('description')}
            />
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="space-y-1">
              <Label>Tags</Label>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className="focus:outline-none"
                  >
                    <Badge
                      variant={selectedTags.includes(tag.id) ? 'default' : 'outline'}
                      style={
                        selectedTags.includes(tag.id)
                          ? { backgroundColor: tag.color, border: 'none' }
                          : { borderColor: tag.color, color: tag.color }
                      }
                    >
                      {tag.name}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Recurring toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_recurring"
              {...register('is_recurring')}
              className="h-4 w-4 rounded border"
            />
            <Label htmlFor="is_recurring" className="font-normal cursor-pointer">
              This is a recurring expense
            </Label>
          </div>

          {isRecurring && (
            <div className="space-y-1">
              <Label>Frequency</Label>
              <Select onValueChange={(v) => setValue('recurring_frequency', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Bi-weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Receipt upload */}
          <div className="space-y-2">
            <Label>Receipt (optional)</Label>
            {receiptPreview ? (
              <div className="relative w-full h-32 rounded-lg overflow-hidden border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={receiptPreview} alt="Receipt preview" className="w-full h-full object-cover" />
                {ocrLoading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="text-white text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                      <p className="text-xs mt-1">Parsing receipt…</p>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => { setReceiptFile(null); setReceiptPreview(null) }}
                  className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5"
                >
                  <X className="h-3 w-3 text-white" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                <Camera className="h-6 w-6 text-muted-foreground mb-1" />
                <span className="text-xs text-muted-foreground">Click to upload receipt</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleReceiptChange}
                />
              </label>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
