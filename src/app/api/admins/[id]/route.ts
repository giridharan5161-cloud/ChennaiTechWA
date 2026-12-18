import { NextRequest, NextResponse } from 'next/server'
import { getSessionUserAsync, sanitizeUser } from '@/lib/auth'
import { mockUsers } from '@/lib/mock-data'
import { deleteUserFromDb, persistUser } from '@/lib/persistence'

export async function PATCH(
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
    const partnerId =
      body.partner_id !== undefined ? String(body.partner_id).trim() : undefined

    if (
      partnerId &&
      mockUsers.some(
        (u) => u.id !== id && (u.partner_id || '').toLowerCase() === partnerId.toLowerCase()
      )
    ) {
      return NextResponse.json({ error: 'Partner ID already in use' }, { status: 409 })
    }

    const updated = {
      ...mockUsers[index],
      ...(body.name !== undefined && { name: String(body.name).trim() || mockUsers[index].name }),
      ...(partnerId !== undefined && { partner_id: partnerId || mockUsers[index].partner_id }),
      updated_at: new Date().toISOString(),
    }

    mockUsers[index] = updated
    await persistUser(updated)
    return NextResponse.json({ admin: sanitizeUser(updated) })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE(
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

  const target = mockUsers[index]
  if (target.is_primary_admin || target.id === 'user-1') {
    return NextResponse.json(
      { error: 'Primary admin cannot be deleted' },
      { status: 403 }
    )
  }

  if (target.id === currentUser.id) {
    return NextResponse.json(
      { error: 'You cannot delete the currently signed-in admin' },
      { status: 400 }
    )
  }

  mockUsers.splice(index, 1)
  await deleteUserFromDb(id)
  return NextResponse.json({ success: true })
}
