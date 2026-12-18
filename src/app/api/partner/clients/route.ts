import { NextRequest, NextResponse } from 'next/server'
import { mockPartnerClientsList, mockTariffs } from '@/lib/mock-data'

export async function GET() {
  return NextResponse.json({
    clients: mockPartnerClientsList,
    total: mockPartnerClientsList.length,
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const tariff_id = String(body.tariff_id || '')

    if (!name || !email || !tariff_id) {
      return NextResponse.json({ error: 'Name, email, and tariff_id are required' }, { status: 400 })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    const tariff = mockTariffs.find((t) => t.id === tariff_id && t.is_active)
    if (!tariff) {
      return NextResponse.json({ error: 'Invalid tariff' }, { status: 400 })
    }

    // Deduplicate by client email to prevent duplicate billing / race condition (BUG-006)
    const duplicate = mockPartnerClientsList.some((c) => c.email.toLowerCase() === email)
    if (duplicate) {
      return NextResponse.json({ error: 'A client with this email already exists' }, { status: 409 })
    }

    const newClient = {
      id: `client-${Date.now()}`,
      name,
      email,
      instance_id: `inst-${Math.floor(10000 + Math.random() * 90000)}`,
      instance_name: `${name} WhatsApp`,
      tariff_id,
      revenue_share_pct: 20,
      created_at: new Date().toISOString(),
      revenue_this_month: 0,
    }

    mockPartnerClientsList.unshift(newClient)

    return NextResponse.json({ client: newClient }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
