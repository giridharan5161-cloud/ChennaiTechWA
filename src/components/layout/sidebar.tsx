'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { LayoutDashboard, Smartphone, CreditCard, Users, ShieldCheck, Settings, HelpCircle, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, exact: true },
  { name: 'Instances', href: '/dashboard/instances', icon: Smartphone, exact: false },
  { name: 'Billing', href: '/dashboard/billing', icon: CreditCard, exact: false },
  { name: 'Partner', href: '/dashboard/partner', icon: Users, exact: false },
  { name: 'Admins', href: '/dashboard/admins', icon: ShieldCheck, exact: false },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings, exact: false },
  { name: 'Help', href: '/dashboard/help', icon: HelpCircle, exact: false },
]

export function Sidebar({
  collapsed,
  mobileOpen = false,
  onToggle,
  onMobileClose,
}: {
  collapsed: boolean
  mobileOpen?: boolean
  onToggle?: () => void
  onMobileClose?: () => void
}) {
  const pathname = usePathname()

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 h-screen flex flex-col border-r border-border bg-surface transition-all duration-200',
          'lg:translate-x-0',
          mobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0',
          collapsed ? 'lg:w-[72px]' : 'lg:w-[260px]'
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {(!collapsed || mobileOpen) && (
            <Link href="/dashboard" className="flex items-center gap-2.5 font-semibold text-base text-text">
              <img
                src="/ChennaiTechLogo.jpeg"
                alt="ChennaiTechWA logo"
                className="h-9 w-9 rounded-lg object-cover border border-border bg-white shrink-0"
              />
              <span className="truncate">ChennaiTechWA</span>
            </Link>
          )}
          {collapsed && !mobileOpen && (
            <Link href="/dashboard" className="hidden lg:flex items-center justify-center mx-auto" aria-label="ChennaiTechWA">
              <img
                src="/ChennaiTechLogo.jpeg"
                alt="ChennaiTechWA"
                className="h-8 w-8 rounded-lg object-cover border border-border bg-white"
              />
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn('hidden lg:inline-flex', collapsed && 'ml-auto')}
          >
            {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onMobileClose}
            aria-label="Close navigation menu"
            className="lg:hidden ml-auto"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main">
          {navigation.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + '/')
            const showLabel = !collapsed || mobileOpen
            return (
              <Tooltip key={item.name} disableHoverableContent={!collapsed}>
                <TooltipTrigger asChild>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      isActive
                        ? 'bg-accent-light text-accent'
                        : 'text-text-muted hover:text-text hover:bg-border',
                      !showLabel && 'justify-center px-2'
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    {showLabel && <span>{item.name}</span>}
                  </Link>
                </TooltipTrigger>
                {!showLabel && (
                  <TooltipContent side="right" align="center">
                    <p>{item.name}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            )
          })}
        </nav>

        <div className="border-t border-border p-4">
          {(!collapsed || mobileOpen) && (
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-text-muted hover:text-text hover:bg-border transition-colors"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
              <span>Settings</span>
            </Link>
          )}
        </div>
      </aside>
    </TooltipProvider>
  )
}
