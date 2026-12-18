import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockInstances } from '@/lib/mock-data'
import { loadInstancesFromDisk, saveInstancesToDisk } from '@/lib/instance-store'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  loadInstancesFromDisk()
  const { id } = await params
  const instance = getInstanceById(id)

  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  const instanceIndex = mockInstances.findIndex((i) => i.id === id)
  const newToken = `tok_${Math.random().toString(36).slice(2, 15)}`

  if (instanceIndex !== -1) {
    mockInstances[instanceIndex] = {
      ...mockInstances[instanceIndex],
      token: newToken,
      updated_at: new Date().toISOString(),
    }
    saveInstancesToDisk()
  }

  return NextResponse.json({ token: newToken })
}