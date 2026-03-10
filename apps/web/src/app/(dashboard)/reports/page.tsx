'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MonthlyTrendChart } from '@/components/reports/MonthlyTrendChart'
import { CategorySpendingReport } from '@/components/reports/CategorySpendingReport'
import { RecurringCalendar } from '@/components/reports/RecurringCalendar'

export default function ReportsPage() {
  const [exportStart, setExportStart] = useState('')
  const [exportEnd, setExportEnd] = useState('')
  const [exportLoading, setExportLoading] = useState(false)

  const handleExport = async (format: string) => {
    setExportLoading(true)
    const params = new URLSearchParams({ format })
    if (exportStart) params.set('start_date', exportStart)
    if (exportEnd) params.set('end_date', exportEnd)
    const res = await fetch(`/api/export?${params}`)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `expenses-report.${format === 'excel' ? 'xlsx' : format}`
      a.click()
      URL.revokeObjectURL(url)
    }
    setExportLoading(false)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">Insights and analytics on your spending</p>
      </div>

      <Tabs defaultValue="trends">
        <TabsList>
          <TabsTrigger value="trends">Monthly Trends</TabsTrigger>
          <TabsTrigger value="categories">By Category</TabsTrigger>
          <TabsTrigger value="recurring">Recurring Calendar</TabsTrigger>
          <TabsTrigger value="export">Export</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Spending Trend (Last 12 Months)</CardTitle>
            </CardHeader>
            <CardContent>
              <MonthlyTrendChart currency="USD" months={12} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <CategorySpendingReport />
        </TabsContent>

        <TabsContent value="recurring" className="mt-4">
          <RecurringCalendar />
        </TabsContent>

        <TabsContent value="export" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Export Expenses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Start Date</Label>
                  <Input type="date" value={exportStart} onChange={(e) => setExportStart(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>End Date</Label>
                  <Input type="date" value={exportEnd} onChange={(e) => setExportEnd(e.target.value)} />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Leave dates empty to export all expenses.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => handleExport('csv')} disabled={exportLoading} variant="outline" className="gap-2">
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
                <Button onClick={() => handleExport('excel')} disabled={exportLoading} variant="outline" className="gap-2">
                  <Download className="h-4 w-4" />
                  Export Excel (.xlsx)
                </Button>
                <Button onClick={() => handleExport('pdf')} disabled={exportLoading} className="gap-2">
                  <Download className="h-4 w-4" />
                  Export PDF Report
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
