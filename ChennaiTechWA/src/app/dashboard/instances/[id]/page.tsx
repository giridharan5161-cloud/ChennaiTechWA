'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { InstanceDetailTabs } from './instance-detail-tabs'

export default function InstanceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const instanceId = params.id as string

  React.useEffect(() => {
    const checkInstance = async () => {
      try {
        const res = await fetch(`/api/instances/${instanceId}`)
        if (!res.ok) {
          router.push('/dashboard/instances')
        }
      } catch {
        router.push('/dashboard/instances')
      }
    }
    checkInstance()
  }, [instanceId, router])

  return <InstanceDetailTabs instanceId={instanceId} />
}