'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Filter, Download, Trash2, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AddExpenseDialog } from '@/components/expenses/AddExpenseDialog'
import { formatAmount } from '@expense-tracker/shared'
import { toast } from 'sonner'

interface Expense {
  id: string
  title: string
  description: string | null
  amount: number
  original_amount: number
  original_currency: string
  expense_date: string
  is_recurring: boolean
  category: { name: string; icon: string; color: string } | null
  tags: { id: string; name: string; color: string }[]
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [categories, setCategories] = useState<{ id: string; name: string; icon: string }[]>([])
  const [baseCurrency, setBaseCurrency] = useState('USD')
  const [exportLoading, setExportLoading] = useState(false)

  const loadExpenses = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), per_page: '20' })
    if (search) params.set('search', search)
    if (filterCategory) params.set('category_id', filterCategory)

    const [expRes, profileRes] = await Promise.all([
      fetch(`/api/expenses?${params}`),
      fetch('/api/profile'),
    ])
    if (expRes.ok) {
      const data = await expRes.json()
      setExpenses(data.data)
      setTotal(data.count)
      setTotalPages(data.total_pages)
    }
    if (profileRes.ok) {
      const p = await profileRes.json()
      setBaseCurrency(p.base_currency ?? 'USD')
    }
    setLoading(false)
  }, [page, search, filterCategory])

  useEffect(() => {
    fetch('/api/categories').then((r) => r.json()).then(setCategories)
  }, [])

  useEffect(() => { loadExpenses() }, [loadExpenses])

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this expense?')) return
    const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Expense deleted')
      loadExpenses()
    }
  }

  const handleExport = async (format: string) => {
    setExportLoading(true)
    const params = new URLSearchParams({ format })
    if (search) params.set('search', search)
    const res = await fetch(`/api/export?${params}`)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `expenses.${format}`
      a.click()
      URL.revokeObjectURL(url)
    }
    setExportLoading(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">{total} total expenses</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search expenses..."
            className="pl-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={filterCategory} onValueChange={(v) => { setFilterCategory(v === 'all' ? '' : v); setPage(1) }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Export */}
        <div className="flex gap-1">
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')} disabled={exportLoading}>
            <Download className="h-3.5 w-3.5 mr-1" />CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('excel')} disabled={exportLoading}>
            <Download className="h-3.5 w-3.5 mr-1" />Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('pdf')} disabled={exportLoading}>
            <Download className="h-3.5 w-3.5 mr-1" />PDF
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 text-center text-muted-foreground">Loading…</div>
          ) : expenses.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              No expenses found. Add your first one!
            </div>
          ) : (
            <div className="divide-y">
              {expenses.map((expense) => (
                <div key={expense.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors">
                  <span className="text-2xl">{expense.category?.icon ?? '📦'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm truncate">{expense.title}</p>
                      {expense.is_recurring && (
                        <Badge variant="secondary" className="text-xs shrink-0">🔄 recurring</Badge>
                      )}
                      {expense.tags?.map((tag) => (
                        <Badge
                          key={tag.id}
                          variant="outline"
                          className="text-xs shrink-0"
                          style={{ borderColor: tag.color, color: tag.color }}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {expense.category?.name} • {expense.expense_date}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-sm">{formatAmount(expense.amount, baseCurrency)}</p>
                    {expense.original_currency !== baseCurrency && (
                      <p className="text-xs text-muted-foreground">
                        {formatAmount(expense.original_amount, expense.original_currency)}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(expense.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>
            Previous
          </Button>
          <span className="flex items-center text-sm text-muted-foreground px-2">
            Page {page} of {totalPages}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages}>
            Next
          </Button>
        </div>
      )}

      <AddExpenseDialog open={showAdd} onOpenChange={setShowAdd} onSuccess={loadExpenses} />
    </div>
  )
}
