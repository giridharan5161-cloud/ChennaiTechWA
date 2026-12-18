'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Sidebar } from './sidebar'
import { Header } from './header'

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false)

  React.useEffect(() => {
    setMobileSidebarOpen(false)
  }, [pathname])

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
