import { NextRequest, NextResponse } from 'next/server'
import { mockUsers } from '@/lib/mock-data'
import { ensureStoreHydrated } from '@/lib/persistence'

export async function POST(request: NextRequest) {
  await ensureStoreHydrated()
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const found = mockUsers.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    )
    if (!found) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }
    if (!found.password) {
      return NextResponse.json(
        { error: 'Admin password is not configured. Set ADMIN_PASSWORD in environment variables.' },
        { status: 503 }
      )
    }
    if (found.password !== password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const { password: _password, ...safeUser } = found
    const isHttps =
      request.nextUrl.protocol === 'https:' ||
      request.headers.get('x-forwarded-proto') === 'https'
    const response = NextResponse.json({ user: safeUser })
    response.cookies.set('auth_token', `session:${found.id}`, {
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
