import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const publicExactPaths = ['/', '/terms', '/privacy']
const publicPrefixes = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/api/auth',
  '/api/health',
  '/api/webhooks',
  '/api/v1',
  '/waInstance',
]

function isValidSessionToken(token: string | undefined): boolean {
  if (!token) return false
  return token === 'mock-session-token' || token.startsWith('session:')
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublicPath =
    publicExactPaths.includes(pathname) ||
    publicPrefixes.some((path) => pathname.startsWith(path))
  const authToken = request.cookies.get('auth_token')?.value
  const isAuthenticated = isValidSessionToken(authToken)

  if (isPublicPath) {
    if (isAuthenticated && (pathname === '/auth/login' || pathname === '/auth/register')) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next()
  }

  if (!isAuthenticated) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const loginUrl = new URL('/auth/login', request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|jpg|jpeg|webp)$).*)',
  ],
}
