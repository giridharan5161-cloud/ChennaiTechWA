import { NextRequest, NextResponse } from 'next/server'
import { mockInvoices } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const invoice = mockInvoices.find((inv) => inv.id === id)
  if (!invoice) {
    return NextResponse.json({ error: 'Record not found' }, { status: 404 })
  }

  const content = [
    `WAapi Plan Record: ${invoice.id}`,
    `Plan: Unlimited (Free)`,
    `Status: Active`,
    `Period: ${invoice.period_start} - ${invoice.period_end}`,
    `Created: ${invoice.created_at}`,
  ].join('\n')

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="plan-record-${invoice.id}.txt"`,
    },
  })
}
