import { NextRequest, NextResponse } from 'next/server'
import { getInstanceById, mockWebhookQueue } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ instanceId: string }> }
) {
  const { instanceId } = await params
  const instance = getInstanceById(instanceId)
  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  return NextResponse.json({
    ok: true,
    instance_id: instance.id,
    status: instance.status,
    webhook_type: instance.webhook_type,
  })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ instanceId: string }> }
) {
  const { instanceId } = await params
  const instance = getInstanceById(instanceId)
  if (!instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 })
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = await request.json()
  } catch {
    payload = { raw: 'empty' }
  }

  const now = new Date().toISOString()
  const item = {
    id: `whq-${Date.now()}`,
    instance_id: instanceId,
    notification_type: String(payload.typeWebhook || payload.event || 'incomingWebhook'),
    payload,
    received_at: now,
    processed_at: now,
    retry_count: 0,
    status: 'done' as const,
    error_message: null,
    created_at: now,
    updated_at: now,
  }

  mockWebhookQueue.unshift(item)

  return NextResponse.json({ ok: true, received_id: item.id })
}
