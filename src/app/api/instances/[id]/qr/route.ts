import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockInstances } from '@/lib/mock-data'
import { ensureStoreHydrated } from '@/lib/persistence'
import { getLiveInstanceQr } from '@/lib/whatsapp-manager'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  if (instance.status === 'authorized') {
    return NextResponse.json({ connected: true, status: 'authorized', instance })
  }

  const forceRefresh = request.nextUrl.searchParams.get('refresh') === '1'
  const result = await getLiveInstanceQr(id, { forceRefresh })

  if (result.connected) {
    return NextResponse.json({
      connected: true,
      status: 'authorized',
      instance: getInstanceById(id),
    })
  }

  if (!result.ok || !result.qr_base64) {
    return NextResponse.json(
      { error: result.error || 'Failed to generate live WhatsApp QR code' },
      { status: 503 }
    )
  }

  return NextResponse.json({
    qr_base64: result.qr_base64,
    expires_at: result.expires_at,
    live: true,
  })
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
