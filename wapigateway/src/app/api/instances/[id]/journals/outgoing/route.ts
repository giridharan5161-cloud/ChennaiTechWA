import { NextRequest, NextResponse } from 'next/server'
import { getChatsByInstance, mockMessages } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const chat = searchParams.get('chat')
  const status = searchParams.get('status')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 50

  let messages = mockMessages.filter((m) => m.instance_id === id && m.direction === 'outgoing')

  if (from) {
    const fromDate = new Date(from).getTime()
    messages = messages.filter((m) => new Date(m.timestamp).getTime() >= fromDate)
  }
  if (to) {
    const toDate = new Date(to).getTime()
    messages = messages.filter((m) => new Date(m.timestamp).getTime() <= toDate)
  }
  if (chat) {
    messages = messages.filter((m) => m.chat_id === chat)
  }
  if (status) {
    messages = messages.filter((m) => m.status === status)
  }

  messages.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  const total = messages.length
  const start = (page - 1) * limit
  const paginated = messages.slice(start, start + limit)

  const chats = getChatsByInstance(id)

  return NextResponse.json({ messages: paginated, total, page, limit, chats })
}