'use client'

import * as React from 'react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'

export default function DashboardLayoutWrapper({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <DashboardLayout>{children}</DashboardLayout>
    </React.Suspense>
  )
}
