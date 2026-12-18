import { NextRequest, NextResponse } from 'next/server'
import { mockInstances, mockSubscriptions, mockTariffs } from '@/lib/mock-data'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { instance_id } = body

    const tariff = mockTariffs[0]
    const targetInstanceId = instance_id || mockInstances[0]?.id || 'inst-1'
    const instIndex = mockInstances.findIndex((i) => i.id === targetInstanceId)
    if (instIndex !== -1) {
      mockInstances[instIndex] = {
        ...mockInstances[instIndex],
        tariff_id: tariff.id,
        tariff,
        updated_at: new Date().toISOString(),
      }
    }

    const subIndex = mockSubscriptions.findIndex((s) => s.instance_id === targetInstanceId)
    const now = new Date()
    if (subIndex !== -1) {
      mockSubscriptions[subIndex] = {
        ...mockSubscriptions[subIndex],
        tariff_id: tariff.id,
        status: 'active',
        updated_at: now.toISOString(),
      }
    }

    return NextResponse.json({ success: true, tariff })
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
}
