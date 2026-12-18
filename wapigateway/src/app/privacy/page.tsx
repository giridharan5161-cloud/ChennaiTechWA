import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-bg px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/auth/register" className="text-sm text-accent hover:underline">
          &larr; Back to registration
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>Privacy Policy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-text-muted">
            <p>
              ChennaiTechWA collects only the account details, instance metadata, and delivery logs necessary to operate the gateway console and deliver webhook notifications.
            </p>
            <p>
              You can export or delete your account data at any time from Settings &rarr; Danger Zone.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
