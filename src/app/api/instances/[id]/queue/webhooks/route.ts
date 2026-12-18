import { NextRequest, NextResponse } from 'next/server'
import { getWebhookQueueByInstance, mockWebhookQueue } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 50

  let queue = getWebhookQueueByInstance(id)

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
    let cleared = 0
    for (let i = mockWebhookQueue.length - 1; i >= 0; i--) {
      if (mockWebhookQueue[i].instance_id === id) {
        mockWebhookQueue.splice(i, 1)
        cleared++
      }
    }
    return NextResponse.json({ cleared })
  }

  if (action === 'retry') {
    let retried = 0
    mockWebhookQueue.forEach((q) => {
      if (q.instance_id === id && (q.status === 'failed' || q.status === 'pending')) {
        q.status = 'pending'
        q.retry_count = 0
        q.error_message = null
        q.updated_at = new Date().toISOString()
        retried++
      }
    })
    return NextResponse.json({ retried })
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}