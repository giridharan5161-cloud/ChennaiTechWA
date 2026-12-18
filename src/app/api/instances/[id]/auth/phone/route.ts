import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById } from '@/lib/mock-data'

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
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 7) {
      return NextResponse.json({ error: 'Please enter a valid phone number' }, { status: 400 })
    }

    return NextResponse.json({ sent: true, phone: `+${digits}` })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
