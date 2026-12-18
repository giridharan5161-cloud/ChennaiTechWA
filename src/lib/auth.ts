import type { NextRequest } from 'next/server'
import { mockUsers } from '@/lib/mock-data'
import { ensureStoreHydrated } from '@/lib/persistence'

export function getSessionUserId(request: NextRequest): string | null {
  const token = request.cookies.get('auth_token')?.value
  if (!token) return null
  if (token === 'mock-session-token') return 'user-1'
  if (token.startsWith('session:')) {
    return token.slice('session:'.length) || null
  }
  return null
}

export function getSessionUser(request: NextRequest) {
  const userId = getSessionUserId(request)
  if (!userId) return null
  return mockUsers.find((u) => u.id === userId) || null
}

export async function getSessionUserAsync(request: NextRequest) {
  await ensureStoreHydrated()
  return getSessionUser(request)
}

export function sanitizeUser<T extends { password?: string }>(user: T): Omit<T, 'password'> {
  const { password: _password, ...safe } = user
  return safe
}
