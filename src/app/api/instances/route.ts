import { NextRequest, NextResponse } from 'next/server'
import { getInstancesByUser, mockInstances, mockTariffs } from '@/lib/mock-data'
import { ensureStoreHydrated, persistInstance } from '@/lib/persistence'

function resolveSiteOrigin(request: NextRequest): string {
  if (process.env.NEXT_PUBLIC_APP_URL?.trim()) {
    return process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, '')
  }
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const host = forwardedHost || request.headers.get('host') || request.nextUrl.host
  const protoHeader = request.headers.get('x-forwarded-proto')
  const proto = protoHeader
    ? protoHeader.split(',')[0].trim()
    : request.nextUrl.protocol.replace(':', '')
  if (host) {
    return `${proto}://${host}`
  }
  if (process.env.RENDER_EXTERNAL_URL?.trim()) {
    return process.env.RENDER_EXTERNAL_URL.trim().replace(/\/+$/, '')
  }
  return ''
}

export async function GET(request: NextRequest) {
  await ensureStoreHydrated()
  const searchParams = request.nextUrl.searchParams
  const q = searchParams.get('q') || ''
  const status = searchParams.get('status') || ''
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
  const limit = 10

  let instances = getInstancesByUser('user-1')

  if (q) {
    instances = instances.filter(
      (i) => i.name.toLowerCase().includes(q.toLowerCase()) || i.id_instance.includes(q)
    )
  }
  if (status) {
    instances = instances.filter((i) => i.status === status)
  }

  const total = instances.length
  const start = (page - 1) * limit
  const paginated = instances.slice(start, start + limit)

  return NextResponse.json({ instances: paginated, total, page, limit })
}

export async function POST(request: NextRequest) {
  await ensureStoreHydrated()
  try {
    const body = await request.json()
    const name = String(body.name || '').trim()
    const tariff_id = body.tariff_id || mockTariffs[0].id

    if (!name) {
      return NextResponse.json({ error: 'Instance name is required' }, { status: 400 })
    }

    const tariff = mockTariffs.find((t) => t.id === tariff_id) || mockTariffs[0]

    const existingNames = getInstancesByUser('user-1').map((i) => i.name.toLowerCase())
    if (existingNames.includes(name.toLowerCase())) {
      return NextResponse.json({ error: 'Instance name already exists' }, { status: 400 })
    }

    const id = `inst-${Date.now()}`
    const origin = resolveSiteOrigin(request)
    const token = `tok_${Math.random().toString(36).slice(2, 15)}`
    const idInstance = `110${Math.floor(100000000 + Math.random() * 900000000)}`

    const newInstance = {
      id,
      user_id: 'user-1',
      partner_id: null,
      name,
      token,
      id_instance: idInstance,
      status: 'unauthorized' as const,
      tariff_id: tariff.id,
      webhook_url: `${origin}/api/webhooks/waapi/${id}`,
      webhook_type: 'http' as const,
      webhook_secret: `whsec_${Math.random().toString(36).slice(2, 14)}`,
      marking: 'none' as const,
      proxy: null,
      phone_number: null,
      wa_name: null,
      wa_avatar_url: null,
      qr_code: null,
      qr_expires_at: null,
      expires_at: null,
      waapi_created_at: new Date().toISOString(),
      last_status_check: new Date().toISOString(),
      last_message_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      tariff,
    }

    mockInstances.unshift(newInstance)
    await persistInstance(newInstance)

    return NextResponse.json({ instance: newInstance }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
