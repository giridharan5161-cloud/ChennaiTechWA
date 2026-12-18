import { NextRequest, NextResponse } from 'next/server'
import { generateMockQrDataUrl, getInstanceById, mockInstances } from '@/lib/mock-data'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  const instanceIndex = mockInstances.findIndex((i) => i.id === id)
  if (instanceIndex !== -1) {
    mockInstances[instanceIndex] = {
      ...mockInstances[instanceIndex],
      status: 'connecting',
      qr_code: generateMockQrDataUrl(`${id}-reboot-${Date.now()}`),
      qr_expires_at: new Date(Date.now() + 1000 * 60 * 30).toISOString(),
      phone_number: null,
      wa_name: null,
      wa_avatar_url: null,
      last_status_check: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  }

  return NextResponse.json({
    status: 'connecting',
    message: 'Instance reboot initiated. Scan the new QR code to reconnect.',
  })
}