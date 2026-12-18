import { NextRequest, NextResponse } from 'next/server'
import { getSessionUserAsync } from '@/lib/auth'
import { mockUsers } from '@/lib/mock-data'
import { persistUser } from '@/lib/persistence'

export async function POST(request: NextRequest) {
  const user = await getSessionUserAsync(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const currentPassword = String(body.currentPassword || '')
    const newPassword = String(body.newPassword || '')

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required' },
        { status: 400 }
      )
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters' },
        { status: 400 }
      )
    }

    const index = mockUsers.findIndex((u) => u.id === user.id)
    if (index === -1) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (mockUsers[index].password !== currentPassword) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 })
    }

    const updated = {
      ...mockUsers[index],
      password: newPassword,
      updated_at: new Date().toISOString(),
    }
    mockUsers[index] = updated
    await persistUser(updated)

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
