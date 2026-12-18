import { NextRequest, NextResponse } from 'next/server'
import { generateMockQrDataUrl, getInstanceById, mockInstances } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  const qr_base64 = generateMockQrDataUrl(`${instance.id_instance}:${instance.token}:${Date.now()}`)
  const expires_at = new Date(Date.now() + 1000 * 60 * 30).toISOString()

  const idx = mockInstances.findIndex((i) => i.id === id)
  if (idx !== -1) {
    mockInstances[idx] = {
      ...mockInstances[idx],
      qr_code: qr_base64,
      qr_expires_at: expires_at,
      updated_at: new Date().toISOString(),
    }
  }

  return NextResponse.json({ qr_base64, expires_at })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const idx = mockInstances.findIndex((i) => i.id === id)

  if (idx === -1) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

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

  return NextResponse.json({ instance: mockInstances[idx], status: 'authorized' })
}
