import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById } from '@/lib/mock-data'
import { requestLivePairingCode } from '@/lib/whatsapp-manager'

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
    const phone = String(body.phone || '').trim()
    const result = await requestLivePairingCode(id, phone)
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error || 'Failed to request pairing code' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      sent: true,
      pairing_code: result.code,
    })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
