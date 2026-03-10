import { Suspense } from 'react'
import { DashboardContent } from '@/components/dashboard/DashboardContent'
import { Loader2 } from 'lucide-react'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Your financial overview</p>
      </div>
      <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
        <DashboardContent />
      </Suspense>
    </div>
  )
}
