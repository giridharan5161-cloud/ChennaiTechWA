import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser, sanitizeUser } from '@/lib/auth'
import { mockUsers } from '@/lib/mock-data'

export async function GET(request: NextRequest) {
  const user = getSessionUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ user: sanitizeUser(user) })
}

export async function PATCH(request: NextRequest) {
  const user = getSessionUser(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const index = mockUsers.findIndex((u) => u.id === user.id)
    if (index === -1) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const updated = {
      ...mockUsers[index],
      ...(body.name !== undefined && { name: String(body.name).trim() || null }),
      ...(body.timezone !== undefined && { timezone: String(body.timezone) }),
      ...(body.language !== undefined && { language: String(body.language) }),
      ...(body.theme !== undefined && { theme: body.theme }),
      ...(body.avatar_url !== undefined && { avatar_url: body.avatar_url }),
      updated_at: new Date().toISOString(),
    }

    mockUsers[index] = updated
    return NextResponse.json({ user: sanitizeUser(updated) })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
