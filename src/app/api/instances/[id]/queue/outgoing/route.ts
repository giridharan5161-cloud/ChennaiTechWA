import { NextRequest, NextResponse } from 'next/server'
import { getOutgoingQueueByInstance, mockOutgoingQueue } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 50

  let queue = getOutgoingQueueByInstance(id)

  if (status) {
    queue = queue.filter((q) => q.status === status)
  }

  const total = queue.length
  const count = queue.filter((q) => q.status === 'pending' || q.status === 'processing' || q.status === 'failed').length
  const start = (page - 1) * limit
  const paginated = queue.slice(start, start + limit)

  return NextResponse.json({ queue: paginated, total, count, page, limit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const action = searchParams.get('action')

  if (action === 'clear') {
    const queueItems = mockOutgoingQueue.filter((q) => q.instance_id === id)
    const clearedCount = queueItems.length
    for (let i = mockOutgoingQueue.length - 1; i >= 0; i--) {
      if (mockOutgoingQueue[i].instance_id === id) {
        mockOutgoingQueue.splice(i, 1)
      }
    }
    return NextResponse.json({ cleared: clearedCount })
  }

  if (action === 'retry') {
    let retried = 0
    mockOutgoingQueue.forEach((q) => {
      if (q.instance_id === id && (q.status === 'failed' || q.status === 'pending')) {
        q.status = 'pending'
        q.attempts = 0
        q.error_message = null
        q.updated_at = new Date().toISOString()
        retried++
      }
    })
    return NextResponse.json({ retried })
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}