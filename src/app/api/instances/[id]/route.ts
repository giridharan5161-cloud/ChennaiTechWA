import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockInstances } from '@/lib/mock-data'
import { deleteInstanceFromDb, ensureStoreHydrated, persistInstance } from '@/lib/persistence'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  return NextResponse.json({ instance })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  const instanceIndex = mockInstances.findIndex((i) => i.id === id)

  if (instanceIndex === -1) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { webhook_url, webhook_type, marking, proxy, name } = body

    const updated = {
      ...mockInstances[instanceIndex],
      ...(webhook_url !== undefined && { webhook_url }),
      ...(webhook_type !== undefined && { webhook_type }),
      ...(marking !== undefined && { marking }),
      ...(proxy !== undefined && { proxy }),
      ...(name !== undefined && { name }),
      updated_at: new Date().toISOString(),
    }

    mockInstances[instanceIndex] = updated
    await persistInstance(updated)

    return NextResponse.json({ instance: updated })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureStoreHydrated()
  const { id } = await params
  const instanceIndex = mockInstances.findIndex((i) => i.id === id)

  if (instanceIndex === -1) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  mockInstances.splice(instanceIndex, 1)
  await deleteInstanceFromDb(id)

  return NextResponse.json({ success: true })
}