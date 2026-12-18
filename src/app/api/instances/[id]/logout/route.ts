import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockInstances } from '@/lib/mock-data'
import { disconnectLiveSession } from '@/lib/whatsapp-manager'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  await disconnectLiveSession(id)

  const instanceIndex = mockInstances.findIndex((i) => i.id === id)
  if (instanceIndex !== -1) {
    mockInstances[instanceIndex] = {
      ...mockInstances[instanceIndex],
      status: 'unauthorized',
      qr_code: null,
      qr_expires_at: null,
      phone_number: null,
      wa_name: null,
      wa_avatar_url: null,
      last_status_check: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  }

  return NextResponse.json({
    status: 'unauthorized',
    message: 'WhatsApp disconnected. Refresh QR code to reconnect.',
  })
}
