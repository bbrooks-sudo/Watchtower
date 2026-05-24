import { requireSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from './Sidebar'
import type { UserRole } from '@/types'

interface AppShellProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

export default async function AppShell({ children, allowedRoles }: AppShellProps) {
  const session = await requireSession()
  const { user } = session

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'CONTRACTOR') redirect('/contractor/report')
    else redirect('/dashboard')
  }

  const supabase = await createClient()

  // Get org name
  const { data: org } = await supabase
    .from('organizations')
    .select('name')
    .eq('id', user.organization_id)
    .single()

  // Get AI flags count (flagged invoices)
  const { count: aiFlags } = await supabase
    .from('invoices')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', user.organization_id)
    .in('status', ['FLAGGED', 'UNDER_REVIEW'])

  // Get pending notices for contractor
  let pendingNotices = 0
  if (user.role === 'CONTRACTOR') {
    const { data: broadcasts } = await supabase
      .from('broadcasts')
      .select('id, broadcast_acks(id)')
      .eq('organization_id', user.organization_id)
      .eq('requires_ack', true)

    pendingNotices = (broadcasts || []).filter(
      b => !(b.broadcast_acks as any[]).some((a: any) => a.user_id === user.id)
    ).length
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', fontFamily: 'Inter, sans-serif' }}>
      <Sidebar
        role={user.role}
        userName={user.full_name}
        orgName={org?.name}
        aiFlags={aiFlags || 0}
        pendingNotices={pendingNotices}
      />
      <main style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', background: '#F7F6F2' }}>
        {children}
      </main>
    </div>
  )
}
