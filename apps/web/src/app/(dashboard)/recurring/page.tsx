'use client'

import { useState } from 'react'
import { RecurringCalendar } from '@/components/reports/RecurringCalendar'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { AddExpenseDialog } from '@/components/expenses/AddExpenseDialog'

export default function RecurringPage() {
  const [showAdd, setShowAdd] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Recurring Expenses</h1>
          <p className="text-muted-foreground">Manage your recurring bills and subscriptions</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Recurring
        </Button>
      </div>
      <RecurringCalendar />
      <AddExpenseDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  )
}
