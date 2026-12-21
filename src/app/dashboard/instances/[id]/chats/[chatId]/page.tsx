'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Send, Paperclip, Image as ImageIcon, Mic, MapPin, Smile, MoreVertical, Loader2, Check, CheckCheck, AlertCircle, Clock, RotateCcw, Trash2, Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'
import { cn, formatRelativeTime } from '@/lib/utils'
import { getMessagesByChat, getChatsByInstance } from '@/lib/mock-data'
import { Message, MessageStatus, Chat } from '@/types'

const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024 // 100MB

const messageTypeIcons: Record<string, React.ReactNode> = {
  text: <span className="text-text" />,
  image: <ImageIcon className="h-4 w-4" />,
  video: <ImageIcon className="h-4 w-4" />,
  document: <span className="text-text">📄</span>,
  audio: <Mic className="h-4 w-4" />,
  sticker: <Smile className="h-4 w-4" />,
  location: <MapPin className="h-4 w-4" />,
  contact: <span className="text-text">👤</span>,
  buttons: <span className="text-text">🔘</span>,
  list: <span className="text-text">📋</span>,
  poll: <span className="text-text">📊</span>,
  reaction: <span className="text-text">↩️</span>,
  extended_text: <span className="text-text" />,
  quoted: <span className="text-text">↩️</span>,
  template: <span className="text-text">📋</span>,
  order: <span className="text-text">📦</span>,
  product: <span className="text-text">🛍️</span>,
}

const statusIcons: Record<MessageStatus, React.ReactNode> = {
  queued: <Clock className="h-3.5 w-3.5 text-text-muted" />,
  sending: <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />,
  sent: <Check className="h-3.5 w-3.5 text-text-muted" />,
  delivered: <CheckCheck className="h-3.5 w-3.5 text-accent" />,
  read: <CheckCheck className="h-3.5 w-3.5 text-success" />,
  failed: <AlertCircle className="h-3.5 w-3.5 text-danger" />,
}

export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const instanceId = params.id as string
  const rawChatId = params.chatId as string
  const chatId = React.useMemo(() => decodeURIComponent(rawChatId), [rawChatId])

  const [messages, setMessages] = React.useState<Message[]>([])
  const [loading, setLoading] = React.useState(true)
  const [sending, setSending] = React.useState(false)
  const [newMessage, setNewMessage] = React.useState('')
  const [attachment, setAttachment] = React.useState<{ file: File; previewUrl: string; type: 'image' | 'document' } | null>(null)
  const [composerError, setComposerError] = React.useState('')
  const [chat, setChat] = React.useState<Chat | null>(null)
  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const imageInputRef = React.useRef<HTMLInputElement>(null)

  const fetchChatData = React.useCallback(async () => {
    const encodedChatId = encodeURIComponent(chatId)
    try {
      const [msgRes, chatRes] = await Promise.all([
        fetch(`/api/instances/${instanceId}/chats/${encodedChatId}/messages?limit=100`),
        fetch(`/api/instances/${instanceId}/chats`),
      ])
      const [msgData, chatData] = await Promise.all([msgRes.json(), chatRes.json()])
      const loadedMessages: Message[] = msgData.messages || []
      setMessages(loadedMessages)

      const foundChat = chatData.chats?.find(
        (c: Chat) => c.id === chatId || c.jid === chatId
      )
      if (foundChat) {
        setChat(foundChat)
      } else if (loadedMessages.length > 0 || chatId.includes('@')) {
        const now = new Date().toISOString()
        setChat({
          id: chatId,
          instance_id: instanceId,
          jid: chatId,
          name: chatId.endsWith('@g.us') ? chatId.split('@')[0] : `+${chatId.split('@')[0]}`,
          is_group: chatId.endsWith('@g.us'),
          last_message_id: loadedMessages[loadedMessages.length - 1]?.id || null,
          unread_count: 0,
          archived: false,
          pinned: false,
          created_at: now,
          updated_at: now,
        })
      } else {
        setChat(null)
      }
    } catch {
      setMessages(getMessagesByChat(chatId))
      setChat(getChatsByInstance(instanceId).find((c) => c.id === chatId || c.jid === chatId) || null)
    } finally {
      setLoading(false)
    }
  }, [instanceId, chatId])

  React.useEffect(() => {
    void fetchChatData()
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchChatData()
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [fetchChatData])

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  React.useEffect(() => {
    return () => {
      if (attachment?.previewUrl) {
        URL.revokeObjectURL(attachment.previewUrl)
      }
    }
  }, [attachment])

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'document') => {
    setComposerError('')
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setComposerError('File too large (max 100MB)')
      return
    }

    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl)
    }

    setAttachment({
      file,
      previewUrl: URL.createObjectURL(file),
      type: kind,
    })
  }

  const clearAttachment = () => {
    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl)
    }
    setAttachment(null)
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    setComposerError('')
    if (!newMessage.trim() && !attachment) return

    if (attachment && attachment.file.size > MAX_ATTACHMENT_BYTES) {
      setComposerError('File too large (max 100MB)')
      return
    }

    setSending(true)
    const tempId = `temp-${Date.now()}`
    const messageType = attachment ? attachment.type : 'text'
    const messageText = newMessage.trim()
    const payloadContent = attachment
      ? { body: messageText, caption: messageText || attachment.file.name, filename: attachment.file.name }
      : { body: messageText }

    const optimisticMessage: Message = {
      id: tempId,
      instance_id: instanceId,
      chat_id: chatId,
      type: messageType,
      direction: 'outgoing',
      status: 'sending',
      content: payloadContent,
      timestamp: new Date().toISOString(),
      message_id_wa: null,
      quoted_message_id: null,
      media_url: attachment ? attachment.previewUrl : null,
      media_size: attachment ? attachment.file.size : null,
      media_mime_type: attachment ? attachment.file.type : null,
      error_message: null,
      is_from_me: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, optimisticMessage])
    setNewMessage('')
    const currentAttachment = attachment
    setAttachment(null)

    try {
      const endpoint = `/api/instances/${instanceId}/chats/${encodeURIComponent(chatId)}/messages`
      let res: Response
      if (currentAttachment) {
        const formData = new FormData()
        formData.append('file', currentAttachment.file)
        formData.append('fileName', currentAttachment.file.name)
        formData.append('type', messageType)
        formData.append('media_mime_type', currentAttachment.file.type || 'application/octet-stream')
        if (messageText) {
          formData.append('caption', messageText)
          formData.append('message', messageText)
        }
        res = await fetch(endpoint, {
          method: 'POST',
          body: formData,
        })
      } else {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'text',
            content: payloadContent,
          }),
        })
      }
      const data = await res.json()
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, id: data.message_id, status: data.status === 'sent' ? 'sent' : 'failed' }
              : m
          )
        )
      } else {
        setComposerError(data.error || 'Failed to send message')
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, id: data.message_id || tempId, status: 'failed', error_message: data.error || 'Failed to send' }
              : m
          )
        )
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, status: 'failed', error_message: 'Network error' } : m))
      )
    } finally {
      setSending(false)
    }
  }

  const handleExportChat = () => {
    const blob = new Blob([JSON.stringify({ chat, messages }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chat-${chatId}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClearHistory = () => {
    if (!confirm('Clear messages from this view?')) return
    setMessages([])
  }

  if (loading) {
    return (
      <div className="flex-1 flex flex-col h-[calc(100vh-8rem)]">
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 flex items-center gap-3 px-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <SkeletonText lines={2} className="w-40" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="max-w-[70%] h-12 rounded-lg" />
          ))}
        </div>
        <div className="border-t border-border p-4">
          <Skeleton className="h-12 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (!chat) {
    return (
      <div className="flex-1 flex items-center justify-center py-16">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-border mx-auto mb-4" aria-hidden="true" />
          <h2 className="text-xl font-medium text-text mb-2">Chat not found</h2>
          <Button onClick={() => router.push(`/dashboard/instances/${instanceId}`)}>Back to Instance</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] bg-bg rounded-lg border border-border overflow-hidden">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/instances/${instanceId}`)} aria-label="Back to instance">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 flex items-center gap-3 min-w-0">
          <Avatar name={chat.name || 'Unknown'} size="md" />
          <div className="min-w-0">
            <p className="font-medium text-text truncate">{chat.name || chat.jid}</p>
            <p className="text-xs text-text-muted truncate font-mono">{chat.jid}</p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="More options">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleClearHistory}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Clear History
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportChat}>
              <Download className="mr-2 h-4 w-4" />
              Export Chat
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-danger focus:text-danger"
              onClick={() => router.push(`/dashboard/instances/${instanceId}`)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Close Chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="flex-1 min-h-0 overflow-hidden">
        <ScrollArea className="h-full p-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center text-text-muted">
              <span className="text-4xl mb-4" aria-hidden="true">💬</span>
              <p className="text-lg font-medium text-text">No messages yet</p>
              <p className="text-sm">Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, index) => {
                const isOutgoing = message.direction === 'outgoing'
                const showTime = index === 0 || messages[index - 1]?.timestamp !== message.timestamp
                const prevMsg = messages[index - 1]
                const showAvatar = !isOutgoing && (prevMsg?.direction !== 'incoming' || prevMsg?.chat_id !== message.chat_id)
                return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    isOutgoing={isOutgoing}
                    showAvatar={showAvatar}
                    showTime={showTime}
                    senderName={chat.name || chat.jid}
                  />
                )
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="shrink-0 border-t border-border bg-surface p-4 space-y-2">
        {composerError && (
          <div className="flex items-center gap-2 rounded-md bg-danger-light px-3 py-2 text-sm text-danger" role="alert">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{composerError}</span>
          </div>
        )}
        {attachment && (
          <div className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2 text-sm">
            <span className="truncate text-text">
              {attachment.file.name} ({(attachment.file.size / (1024 * 1024)).toFixed(2)} MB)
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={clearAttachment} aria-label="Remove attachment">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        <form onSubmit={handleSendMessage} className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => handleFileSelected(e, 'document')}
          />
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => handleFileSelected(e, 'image')}
          />
          <div className="flex items-center gap-1 text-text-muted">
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label="Attach file"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label="Attach image"
              onClick={() => imageInputRef.current?.click()}
            >
              <ImageIcon className="h-5 w-5" />
            </Button>
          </div>
          <div className="relative flex-1">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message…"
              className="w-full min-h-[44px] max-h-48 px-4 py-2.5 bg-bg border border-border-input rounded-xl text-base resize-none focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-accent-light"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSendMessage(e)
                }
              }}
            />
          </div>
          <Button
            type="submit"
            size="icon"
            className="h-11 w-11 rounded-xl shrink-0"
            disabled={(!newMessage.trim() && !attachment) || sending}
            aria-label="Send message"
          >
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </Button>
        </form>
      </div>
    </div>
  )
}

function MessageBubble({
  message,
  isOutgoing,
  showAvatar,
  showTime,
  senderName,
}: {
  message: Message
  isOutgoing: boolean
  showAvatar: boolean
  showTime: boolean
  senderName: string
}) {
  const content = message.content as Record<string, unknown>
  const status = message.status

  return (
    <div className={cn('flex gap-2 max-w-[80%]', isOutgoing ? 'ml-auto flex-row-reverse' : '')}>
      {showAvatar && !isOutgoing && (
        <Avatar name={senderName} size="sm" className="mt-1 shrink-0" />
      )}
      <div className={cn('flex flex-col', isOutgoing ? 'items-end' : 'items-start')}>
        {!isOutgoing && showAvatar && (
          <p className="text-xs text-text-muted ml-1 mb-1">{senderName}</p>
        )}
        <div
          className={cn(
            'relative rounded-2xl px-4 py-2',
            isOutgoing
              ? 'bg-accent text-accent-on rounded-tr-none'
              : 'bg-surface border border-border text-text rounded-tl-none'
          )}
        >
          {message.type === 'text' || message.type === 'extended_text' ? (
            <p className="whitespace-pre-wrap break-words">{content.body as string}</p>
          ) : message.type === 'image' && content.caption ? (
            <div className="space-y-2">
              {message.media_url && (
                <img
                  src={message.media_url}
                  alt={(content.caption as string) || 'Image'}
                  className="max-w-xs rounded-lg"
                />
              )}
              <p className="whitespace-pre-wrap break-words">{content.caption as string}</p>
            </div>
          ) : message.type === 'image' ? (
            <img
              src={message.media_url || ''}
              alt="Image"
              className="max-w-xs rounded-lg"
            />
          ) : message.type === 'document' ? (
            <div className="flex items-center gap-3 p-2 bg-bg/50 rounded-lg">
              <span className="text-2xl">📄</span>
              <div>
                <p className="font-medium truncate max-w-xs">{(content.caption as string) || (content.filename as string) || 'Document'}</p>
                <p className="text-xs text-text-muted">
                  {message.media_size ? `${(message.media_size / 1024).toFixed(1)} KB` : ''}
                </p>
              </div>
            </div>
          ) : message.type === 'location' ? (
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              <span>Location: {content.latitude as string}, {content.longitude as string}</span>
            </div>
          ) : message.type === 'contact' ? (
            <div className="flex items-center gap-2 p-2 bg-bg/50 rounded-lg">
              <span className="text-2xl">👤</span>
              <div>
                <p className="font-medium">{content.name as string}</p>
                <p className="text-xs text-text-muted">{content.phone as string}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-text-muted text-sm">
              {messageTypeIcons[message.type] || <span />}
              <span>[{message.type}]</span>
            </div>
          )}
          {message.quoted_message_id && (
            <div className="mt-2 pt-2 border-t border-current/20 text-xs text-current/80">
              Quoted message
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 mt-1 px-1">
          {showTime && <span className="text-xs text-text-muted">{formatRelativeTime(message.timestamp)}</span>}
          {isOutgoing && (
            <span className="flex items-center" aria-label={`Message ${status}`}>
              {statusIcons[status]}
            </span>
          )}
          {message.error_message && (
            <Button variant="ghost" size="icon" className="h-6 w-6 text-danger" onClick={() => alert(message.error_message)}>
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
