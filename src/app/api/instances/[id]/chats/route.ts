import { NextRequest, NextResponse } from 'next/server'
import { getChatsByInstance, getMessagesByChat, mockChats } from '@/lib/mock-data'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const searchParams = request.nextUrl.searchParams
  const q = searchParams.get('q') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 20

  let chats = getChatsByInstance(id)

  if (q) {
    chats = chats.filter(
      (c) => c.name?.toLowerCase().includes(q.toLowerCase()) || c.jid.includes(q)
    )
  }

  chats = chats.map((chat) => {
    const messages = getMessagesByChat(chat.id)
    const lastMessage = messages[messages.length - 1]
    return { ...chat, last_message: lastMessage }
  })

  chats.sort((a, b) => {
    const aTime = a.last_message ? new Date(a.last_message.timestamp).getTime() : 0
    const bTime = b.last_message ? new Date(b.last_message.timestamp).getTime() : 0
    return bTime - aTime
  })

  const total = chats.length
  const start = (page - 1) * limit
  const paginated = chats.slice(start, start + limit)

  return NextResponse.json({ chats: paginated, total, page, limit })
}