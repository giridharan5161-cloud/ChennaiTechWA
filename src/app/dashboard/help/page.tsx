import Link from 'next/link'
import { BookOpen, Code2, KeyRound, Webhook } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-text">Help &amp; API Reference</h1>
        <p className="text-text-muted">Quick guide to authenticating instances, sending messages, and receiving webhooks.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <KeyRound className="h-5 w-5 text-accent mb-1" aria-hidden="true" />
            <CardTitle className="text-lg">1. Pair Your Instance</CardTitle>
            <CardDescription>Link a WhatsApp account via QR code or phone verification code.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-text-muted space-y-2">
            <p>Open any instance from the Instances page, then scan the QR code in WhatsApp &rarr; Linked Devices.</p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/instances">Go to Instances</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Webhook className="h-5 w-5 text-accent mb-1" aria-hidden="true" />
            <CardTitle className="text-lg">2. Configure Webhooks</CardTitle>
            <CardDescription>Receive incoming messages and status updates over HTTPS POST.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-text-muted">
            <p>Set an HTTPS endpoint under Instance Overview or Settings. Failed deliveries are queued and can be retried from the Queues tab.</p>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-accent" aria-hidden="true" />
              <CardTitle className="text-lg">3. Send a Text Message</CardTitle>
            </div>
            <CardDescription>Use your Instance ID and API Token from the instance overview.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="rounded-lg bg-bg border border-border p-4 text-xs font-mono overflow-x-auto text-text">
{`curl -X POST "https://your-domain.com/waInstance{idInstance}/sendMessage/{apiTokenInstance}" \\
  -H "Content-Type: application/json" \\
  -d '{"chatId": "919876543210@s.whatsapp.net", "message": "Hello from ChennaiTechWA!"}'`}
            </pre>
            <div className="mt-4 flex items-center gap-2 text-xs text-text-muted">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Copy your exact Base API URL, Instance ID, and Token from Instance Overview.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
