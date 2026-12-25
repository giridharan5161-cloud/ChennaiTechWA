import { NextRequest, NextResponse } from 'next/server'
import { mockUser, mockUsers } from '@/lib/mock-data'
import { ensureStoreHydrated, persistUser } from '@/lib/persistence'

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_ALLOW_SIGNUP !== 'true') {
    return NextResponse.json(
      { error: 'Public registration is currently disabled' },
      { status: 403 }
    )
  }
  await ensureStoreHydrated()
  try {
    const body = await request.json()
    const { name, email, password } = body

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 })
    }

    if (String(password).length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const exists = mockUsers.some((u) => u.email.toLowerCase() === normalizedEmail)
    if (exists) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const suffix = Math.floor(100 + Math.random() * 900)
    const newUser = {
      ...mockUser,
      id: `user-${Date.now()}`,
      name: String(name).trim(),
      email: normalizedEmail,
      role: 'admin' as const,
      is_primary_admin: false,
      is_partner: true,
      partner_id: `CTWA-PARTNER-${suffix}`,
      partner_key: `pk_live_${Math.random().toString(36).slice(2, 12)}`,
      created_at: now,
      updated_at: now,
    }

    const createdUser = { ...newUser, password: String(password) }
    mockUsers.push(createdUser)
    await persistUser(createdUser)

    const isHttps =
      request.nextUrl.protocol === 'https:' ||
      request.headers.get('x-forwarded-proto') === 'https'
    const response = NextResponse.json({ user: newUser }, { status: 201 })
    response.cookies.set('auth_token', `session:${newUser.id}`, {
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })

    return response
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
