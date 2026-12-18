import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockInstances } from '@/lib/mock-data'
import { rebootLiveSession } from '@/lib/whatsapp-manager'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  const qrResult = await rebootLiveSession(id)

  const instanceIndex = mockInstances.findIndex((i) => i.id === id)
  if (instanceIndex !== -1) {
    mockInstances[instanceIndex] = {
      ...mockInstances[instanceIndex],
      status: qrResult.connected ? 'authorized' : 'connecting',
      qr_code: qrResult.qr_base64 || null,
      qr_expires_at: qrResult.expires_at || null,
      last_status_check: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  }

  return NextResponse.json({
    status: qrResult.connected ? 'authorized' : 'connecting',
    message: qrResult.connected
      ? 'Instance reconnected.'
      : 'Instance reboot initiated. Scan the new QR code to connect.',
  })
}
