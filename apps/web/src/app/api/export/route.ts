import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { formatAmount } from '@expense-tracker/shared'

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const format = searchParams.get('format') ?? 'csv' // csv | excel | pdf
  const startDate = searchParams.get('start_date')
  const endDate = searchParams.get('end_date')

  // Fetch expenses
  let query = supabase
    .from('expenses')
    .select(`*, category:categories(name, icon), tags:expense_tags(tag:tags(name))`)
    .eq('user_id', user.id)
    .order('expense_date', { ascending: false })

  if (startDate) query = query.gte('expense_date', startDate)
  if (endDate) query = query.lte('expense_date', endDate)

  const { data: expenses, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const rows = (expenses ?? []).map((e) => ({
    date: e.expense_date,
    title: e.title,
    description: e.description ?? '',
    category: (e.category as { name: string } | null)?.name ?? '',
    amount: e.amount,
    original_amount: e.original_amount,
    currency: e.original_currency,
    tags: ((e.tags as { tag: { name: string } }[]) ?? []).map((t) => t.tag.name).join(', '),
    is_recurring: e.is_recurring ? 'Yes' : 'No',
  }))

  if (format === 'csv') {
    const headers = ['Date', 'Title', 'Description', 'Category', 'Amount', 'Original Amount', 'Currency', 'Tags', 'Recurring']
    const csvLines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.date,
          `"${r.title.replace(/"/g, '""')}"`,
          `"${r.description.replace(/"/g, '""')}"`,
          `"${r.category}"`,
          r.amount.toFixed(2),
          r.original_amount.toFixed(2),
          r.currency,
          `"${r.tags}"`,
          r.is_recurring,
        ].join(',')
      ),
    ]
    const csv = csvLines.join('\n')
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="expenses-${startDate ?? 'all'}-${endDate ?? 'all'}.csv"`,
      },
    })
  }

  if (format === 'excel') {
    const ExcelJS = await import('exceljs')
    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Expenses')

    ws.columns = [
      { header: 'Date', key: 'date', width: 12 },
      { header: 'Title', key: 'title', width: 30 },
      { header: 'Description', key: 'description', width: 40 },
      { header: 'Category', key: 'category', width: 18 },
      { header: 'Amount', key: 'amount', width: 12 },
      { header: 'Original Amount', key: 'original_amount', width: 15 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Tags', key: 'tags', width: 20 },
      { header: 'Recurring', key: 'is_recurring', width: 10 },
    ]

    // Style header
    ws.getRow(1).font = { bold: true }
    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2563EB' },
    }
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }

    rows.forEach((r) => ws.addRow(r))

    // Add total row
    ws.addRow({})
    const totalRow = ws.addRow({ title: 'TOTAL', amount: rows.reduce((s, r) => s + r.amount, 0) })
    totalRow.font = { bold: true }

    const buffer = await wb.xlsx.writeBuffer()
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="expenses-${startDate ?? 'all'}-${endDate ?? 'all'}.xlsx"`,
      },
    })
  }

  if (format === 'pdf') {
    const { jsPDF } = await import('jspdf')
    const autoTable = (await import('jspdf-autotable')).default
    const doc = new jsPDF({ orientation: 'landscape' })

    doc.setFontSize(18)
    doc.text('Expense Report', 14, 22)
    doc.setFontSize(11)
    doc.text(`Period: ${startDate ?? 'All'} to ${endDate ?? 'All'}`, 14, 30)
    doc.text(`Total: ${rows.reduce((s, r) => s + r.amount, 0).toFixed(2)}`, 14, 37)

    autoTable(doc, {
      head: [['Date', 'Title', 'Category', 'Amount', 'Currency', 'Tags']],
      body: rows.map((r) => [r.date, r.title, r.category, r.amount.toFixed(2), r.currency, r.tags]),
      startY: 45,
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 },
    })

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'))
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="expenses-${startDate ?? 'all'}-${endDate ?? 'all'}.pdf"`,
      },
    })
  }

  return NextResponse.json({ error: 'Invalid format' }, { status: 400 })
}
