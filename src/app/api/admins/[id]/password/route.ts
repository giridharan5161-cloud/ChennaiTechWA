import { NextRequest, NextResponse } from 'next/server'
import { getSessionUserAsync } from '@/lib/auth'
import { mockUsers } from '@/lib/mock-data'
import { persistUser } from '@/lib/persistence'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getSessionUserAsync(request)
  if (!currentUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const index = mockUsers.findIndex((u) => u.id === id)
  if (index === -1) {
    return NextResponse.json({ error: 'Admin not found' }, { status: 404 })
  }

  try {
    const body = await request.json()
    const newPassword = String(body.newPassword || '')
    const currentPassword = body.currentPassword !== undefined ? String(body.currentPassword) : undefined

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    const target = mockUsers[index]
    if (target.is_primary_admin && currentPassword !== undefined) {
      if (target.password !== currentPassword) {
        return NextResponse.json(
          { error: 'Current password is incorrect' },
          { status: 401 }
        )
      }
    }

    const updated = {
      ...target,
      password: newPassword,
      updated_at: new Date().toISOString(),
    }
    mockUsers[index] = updated
    await persistUser(updated)

    return NextResponse.json({ success: true, message: 'Password updated successfully' })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
