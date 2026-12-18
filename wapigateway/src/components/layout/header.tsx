'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Bell, Moon, Sun, User, LogOut, Command, Search, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'

export function Header({
  collapsed = false,
  onMenuClick,
}: {
  collapsed?: boolean
  onMenuClick: () => void
}) {
  const router = useRouter()
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light')
  const [searchValue, setSearchValue] = React.useState('')
  const [user, setUser] = React.useState<{
    name: string
    email: string
    avatar: string | null
    partner_id?: string | null
  }>({
    name: 'ChennaiTechWA',
    email: '',
    avatar: '/ChennaiTechLogo.jpeg',
    partner_id: 'CTWA-PARTNER-001',
  })

  React.useEffect(() => {
    const saved = localStorage.getItem('theme') as 'light' | 'dark' | null
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const activeTheme = saved || (prefersDark ? 'dark' : 'light')
    setTheme(activeTheme)
    document.documentElement.classList.toggle('dark', activeTheme === 'dark')

    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser({
            name: data.user.name || data.user.email,
            email: data.user.email,
            avatar: data.user.avatar_url || '/ChennaiTechLogo.jpeg',
            partner_id: data.user.partner_id,
          })
        }
      })
      .catch(() => {})
  }, [])

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const query = searchValue.trim()
    router.push(query ? `/dashboard/instances?q=${encodeURIComponent(query)}` : '/dashboard/instances')
  }

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      router.push('/auth/login')
      router.refresh()
    }
  }

  return (
    <TooltipProvider>
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-40 h-16 border-b border-border bg-surface/80 backdrop-blur-sm transition-all duration-200',
          collapsed ? 'lg:left-[72px]' : 'lg:left-[260px]'
        )}
      >
        <div className="flex h-full items-center justify-between px-4 gap-4">
          <div className="flex items-center gap-4 lg:hidden">
            <Button variant="ghost" size="icon" onClick={onMenuClick} aria-label="Open menu">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>

          <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" aria-hidden="true" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search instances, IDs…"
                className="h-9 w-full rounded-md border border-border-input bg-bg px-10 py-1.5 text-sm text-text placeholder:text-text-muted focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-accent-light"
                aria-label="Search instances"
              />
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1 px-2 py-0.5 text-xs text-text-muted bg-border rounded">
                <Command className="h-3 w-3" aria-hidden="true" />
                <span>K</span>
              </kbd>
            </div>
          </form>

          <div className="flex items-center gap-2 ml-auto">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}>
                  {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{theme === 'light' ? 'Dark mode' : 'Light mode'}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Notifications" asChild>
                  <Link href="/dashboard/settings?tab=notifications">
                    <Bell className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Notifications</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 w-9 p-0" aria-label="User menu">
                  <Avatar name={user.name} src={user.avatar ?? undefined} size="sm" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium text-text">{user.name}</p>
                    <p className="text-xs text-text-muted truncate">{user.email}</p>
                    {user.partner_id && (
                      <p className="text-[11px] font-mono text-accent truncate">{user.partner_id}</p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings" className="flex w-full items-center justify-between">
                    <span>Settings</span>
                    <User className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-danger focus:text-danger" onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
    </TooltipProvider>
  )
}
