import { NextResponse } from 'next/server'
import { isDatabaseEnabled } from '@/lib/db'

export async function GET() {
  return NextResponse.json({
    ok: true,
    status: 'healthy',
    database: isDatabaseEnabled() ? 'postgresql' : 'memory',
    timestamp: new Date().toISOString(),
  })
}
