import { NextResponse, connection } from 'next/server'
import { mockSubscriptions, mockUsageMeters } from '@/lib/mock-data'

export async function GET() {
  await connection()
  return NextResponse.json({
    subscriptions: mockSubscriptions,
    usage: mockUsageMeters,
  })
}
