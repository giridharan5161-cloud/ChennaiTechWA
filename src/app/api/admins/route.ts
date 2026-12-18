import { NextRequest, NextResponse } from 'next/server'
import { getSessionUserAsync, sanitizeUser } from '@/lib/auth'
import { mockUser, mockUsers } from '@/lib/mock-data'
import { persistUser } from '@/lib/persistence'

export async function GET(request: NextRequest) {
  const currentUser = await getSessionUserAsync(request)
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admins = mockUsers
    .map((u) => sanitizeUser(u))
    .sort((a, b) => Number(Boolean(b.is_primary_admin)) - Number(Boolean(a.is_primary_admin)))

  return NextResponse.json({ admins, total: admins.length })
}

export async function POST(request: NextRequest) {
  const currentUser = await getSessionUserAsync(request)
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const partnerIdInput = String(body.partner_id || '').trim()

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    if (mockUsers.some((u) => u.email.toLowerCase() === email)) {
      return NextResponse.json({ error: 'Admin email already exists' }, { status: 409 })
    }

    const partnerId =
      partnerIdInput || `CTWA-PARTNER-${Math.floor(100 + Math.random() * 900)}`

    if (
      mockUsers.some(
        (u) => (u.partner_id || '').toLowerCase() === partnerId.toLowerCase()
      )
    ) {
      return NextResponse.json({ error: 'Partner ID already exists' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const newAdmin = {
      ...mockUser,
      id: `admin-${Date.now()}`,
      name,
      email,
      avatar_url: null,
      role: 'admin' as const,
      is_primary_admin: false,
      is_partner: true,
      partner_id: partnerId,
      partner_key: `pk_live_${Math.random().toString(36).slice(2, 12)}`,
      created_at: now,
      updated_at: now,
      password,
    }

    mockUsers.push(newAdmin)
    await persistUser(newAdmin)

    return NextResponse.json({ admin: sanitizeUser(newAdmin) }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
