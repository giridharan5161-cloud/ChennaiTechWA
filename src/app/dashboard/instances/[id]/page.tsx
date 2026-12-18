'use client'

import { useParams } from 'next/navigation'
import { InstanceDetailTabs } from './instance-detail-tabs'

export default function InstanceDetailPage() {
  const params = useParams()
  const instanceId = params.id as string

  return <InstanceDetailTabs instanceId={instanceId} />
}
