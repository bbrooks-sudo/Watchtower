'use client'
import { useState, useEffect } from 'react'
import Topbar from '@/components/layout/Topbar'
import { Card, CardHead, Badge, Btn, EmptyState } from '@/components/ui'
import { formatDate } from '@/lib/utils'

export default function ContractorNoticesPage() {
  const [broadcasts, setBroadcasts] = useState<any[]>([])
  const [acking, setAcking] = useState<string|null>(null)
  const [userId, setUserId] = useState<string>('')

  useEffect(() => {
    fetch('/api/broadcasts').then(r => r.json()).then(setBroadcasts)
    // Get user id for ack check
    fetch('/api/auth/me').then(r => r.json()).then(d => d.id && setUserId(d.id)).catch(()=>{})
  }, [])

  const acknowledge = async (broadcastId: string) => {
    setAcking(broadcastId)
    await fetch('/api/broadcasts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcastId }),
    })
    setBroadcasts(prev => prev.map(b =>
      b.id === broadcastId
        ? { ...b, broadcast_acks: [...(b.broadcast_acks || []), { user_id: userId, acked_at: new Date().toISOString() }] }
        : b
    ))
    setAcking(null)
  }

  const isAcked = (b: any) => (b.broadcast_acks || []).some((a: any) => a.user_id === userId)
  const pending = broadcasts.filter(b => b.requires_ack && !isAcked(b))

  return (
    <div>
      <Topbar title="Notices">
        {pending.length > 0 && <Badge variant="warn">{pending.length} requires acknowledgement</Badge>}
      </Topbar>
      <div style={{ padding: 20, maxWidth: 640, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {broadcasts.length === 0 && (
          <EmptyState icon="◉" title="No notices" subtitle="Company-wide notices and announcements will appear here." />
        )}
        {broadcasts.map((b: any) => {
          const acked = isAcked(b)
          return (
            <Card key={b.id} style={{ border: !acked && b.requires_ack ? '0.5px solid #E8A020' : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#0A2240', marginBottom: 2 }}>{b.subject}</div>
                  <div style={{ fontSize: 11, color: '#7A8FA6' }}>{formatDate(b.sent_at)} · from {b.users?.full_name}</div>
                </div>
                {b.requires_ack && (
                  <Badge variant={acked ? 'ok' : 'warn'}>{acked ? '✓ Acknowledged' : '⚠ Action required'}</Badge>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#0A2240', lineHeight: 1.7, whiteSpace: 'pre-wrap', marginBottom: 14 }}>{b.body}</div>
              {b.requires_ack && !acked && (
                <Btn variant="amber" small onClick={() => acknowledge(b.id)} loading={acking === b.id} disabled={acking === b.id}>
                  ✓ Acknowledge this notice
                </Btn>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
