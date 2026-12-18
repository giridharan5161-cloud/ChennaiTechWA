import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockInstances } from '@/lib/mock-data'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const instance = getInstanceById(id)
  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  try {
    const body = await request.json()
    const code = String(body.code || '').trim()
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Enter a 6-digit verification code' }, { status: 400 })
    }

    const idx = mockInstances.findIndex((i) => i.id === id)
    if (idx !== -1) {
      mockInstances[idx] = {
        ...mockInstances[idx],
        status: 'authorized',
        qr_code: null,
        qr_expires_at: null,
        phone_number: mockInstances[idx].phone_number || '+15550001234',
        wa_name: mockInstances[idx].wa_name || mockInstances[idx].name,
        last_status_check: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    }

    return NextResponse.json({ status: 'authorized' })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
