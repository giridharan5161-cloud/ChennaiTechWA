'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { clearAllClientCache } from '@/lib/client-cache'
import { Sidebar } from './sidebar'
import { Header } from './header'

const IDLE_TIMEOUT_MS = 15 * 60 * 1000
const ACTIVITY_STORAGE_KEY = 'ctwa_last_activity'

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false)
  const signingOutRef = React.useRef(false)

  React.useEffect(() => {
    setMobileSidebarOpen(false)
  }, [pathname])

  React.useEffect(() => {
    const readLastActivity = (): number => {
      try {
        const raw = Number(localStorage.getItem(ACTIVITY_STORAGE_KEY))
        return Number.isFinite(raw) && raw > 0 ? raw : Date.now()
      } catch {
        return Date.now()
      }
    }

    const writeActivity = (ts: number) => {
      try {
        localStorage.setItem(ACTIVITY_STORAGE_KEY, String(ts))
      } catch {
        // ignore storage restrictions
      }
    }

    let lastWrite = Date.now()
    writeActivity(lastWrite)

    const performIdleSignout = async () => {
      if (signingOutRef.current) return
      signingOutRef.current = true
      try {
        await fetch('/api/auth/logout', { method: 'POST' })
      } catch {
        // still clear client state and redirect
      }
      clearAllClientCache()
      try {
        sessionStorage.clear()
        localStorage.removeItem(ACTIVITY_STORAGE_KEY)
      } catch {
        // ignore
      }
      window.location.replace('/auth/login?reason=idle')
    }

    const markActive = () => {
      const now = Date.now()
      if (now - lastWrite > 5000) {
        lastWrite = now
        writeActivity(now)
      }
    }

    const checkIdle = () => {
      if (Date.now() - readLastActivity() >= IDLE_TIMEOUT_MS) {
        void performIdleSignout()
      }
    }

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ]
    for (const evt of events) {
      window.addEventListener(evt, markActive, { passive: true })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkIdle()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    const interval = window.setInterval(checkIdle, 30_000)

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, markActive)
      }
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearInterval(interval)
    }
  }, [])

  return (
    <div className="min-h-screen bg-bg">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-overlay lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      <React.Suspense fallback={null}>
        <Sidebar
          collapsed={sidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          onToggle={() => setSidebarCollapsed((prev) => !prev)}
          onMobileClose={() => setMobileSidebarOpen(false)}
        />
      </React.Suspense>
      <Header
        collapsed={sidebarCollapsed}
        onMenuClick={() => setMobileSidebarOpen(true)}
      />
      <main
        className={cn(
          'pt-16 min-h-screen transition-all duration-200',
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]'
        )}
        id="main-content"
        tabIndex={-1}
      >
        <div className="p-6 max-w-[1280px] mx-auto">
          <React.Suspense fallback={<div className="py-12 text-center text-text-muted">Loading…</div>}>
            {children}
          </React.Suspense>
        </div>
      </main>
    </div>
  )
}
