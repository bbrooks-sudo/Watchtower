import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, CardHead, InfoRow, Badge } from '@/components/ui'
import { formatDate } from '@/lib/utils'

export default async function SettingsPage() {
  const { user } = await requireSession()
  const supabase = await createClient()

  const { data: org } = await supabase.from('organizations').select('*').eq('id', user.organization_id).single()
  const { data: members } = await supabase.from('users').select('id,full_name,email,role,created_at').eq('organization_id', user.organization_id).neq('role', 'CONTRACTOR').order('created_at')

  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN']}>
      <Topbar title="Settings" />
      <div style={{ padding: 20, maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Card>
          <CardHead>Organization</CardHead>
          <InfoRow label="Name" value={org?.name} />
          <InfoRow label="Plan" value={<Badge variant="navy">{org?.plan}</Badge>} />
          <InfoRow label="Slug" value={org?.slug} />
          <InfoRow label="Created" value={formatDate(org?.created_at)} />
        </Card>
        <Card>
          <CardHead>Team members</CardHead>
          {(members||[]).map((m: any) => (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '0.5px solid #F0F4F8' }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#0A2240' }}>{m.full_name}</div>
                <div style={{ fontSize: 11, color: '#7A8FA6' }}>{m.email}</div>
              </div>
              <Badge variant="navy">{m.role.toLowerCase().replace('_',' ')}</Badge>
            </div>
          ))}
        </Card>
        <Card>
          <CardHead>Approval thresholds</CardHead>
          <InfoRow label="Manager only" value={`Under $${org?.settings?.approval_thresholds?.manager_only?.toLocaleString()}`} />
          <InfoRow label="Manager + Finance" value={`$${org?.settings?.approval_thresholds?.manager_only?.toLocaleString()} – $${org?.settings?.approval_thresholds?.manager_finance?.toLocaleString()}`} />
          <InfoRow label="Executive required" value={`Over $${org?.settings?.approval_thresholds?.manager_finance?.toLocaleString()}`} />
        </Card>
      </div>
    </AppShell>
  )
}
