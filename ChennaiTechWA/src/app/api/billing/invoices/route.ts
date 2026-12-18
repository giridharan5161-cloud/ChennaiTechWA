import { NextResponse, connection } from 'next/server'
import { getInvoicesByUser } from '@/lib/mock-data'

export async function GET() {
  await connection()
  const invoices = getInvoicesByUser('user-1')
  return NextResponse.json({ invoices, total: invoices.length })
}
