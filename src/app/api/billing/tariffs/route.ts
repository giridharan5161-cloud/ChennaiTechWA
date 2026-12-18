import { NextResponse } from 'next/server'
import { mockTariffs } from '@/lib/mock-data'

export async function GET() {
  const activeTariffs = mockTariffs.filter((t) => t.is_active)
  return NextResponse.json({ tariffs: activeTariffs })
}