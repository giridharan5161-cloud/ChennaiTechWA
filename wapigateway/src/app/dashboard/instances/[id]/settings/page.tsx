'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

export default function InstanceSettingsRedirectPage() {
  const params = useParams()
  const router = useRouter()
  const instanceId = params.id as string

  React.useEffect(() => {
    router.replace(`/dashboard/instances/${instanceId}?tab=settings`)
  }, [instanceId, router])

  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="h-6 w-6 animate-spin text-accent" aria-label="Loading instance settings" />
    </div>
  )
}
