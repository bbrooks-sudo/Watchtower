import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, Badge, Avatar, EmptyState, InfoRow } from '@/components/ui'
import { formatDate } from '@/lib/utils'

export default async function ContractsPage() {
  const { user } = await requireSession()
  const supabase = await createClient()

  const { data: contractors } = await supabase
    .from('contractors')
    .select('id,role_title,agreed_rate,rate_ceiling,start_date,end_date,status,agreement_url,agreement_signed_at,cfo_approved_at,users(full_name,email)')
    .eq('organization_id', user.organization_id)
    .order('created_at', { ascending: false })

  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE','OPERATIONS']}>
      <Topbar title="Contracts library">
        <button className="btn btn-amber btn-sm">+ New contract</button>
      </Topbar>
      <div style={{ padding: 20 }}>
        <Card>
          <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1.5fr 1fr 1fr 1fr 1fr 1fr', borderBottom: '0.5px solid #E0E8F0', paddingBottom: 10, marginBottom: 4 }}>
            {['Contractor','Role','Rate','Period','Status','Agreement','CFO signed'].map(h => (
              <div key={h} style={{ fontSize: 10, fontWeight: 600, color: '#7A8FA6', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</div>
            ))}
          </div>
          {!(contractors?.length) && <EmptyState icon="⊟" title="No contracts yet" subtitle="Contractor agreements will appear here once signed." />}
          {contractors?.map((c: any) => (
            <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1.5fr 1fr 1fr 1fr 1fr 1fr', padding: '11px 0', borderBottom: '0.5px solid #F0F4F8', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar name={c.users?.full_name || '?'} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#0A2240' }}>{c.users?.full_name}</div>
                  <div style={{ fontSize: 10, color: '#7A8FA6' }}>{c.users?.email}</div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#7A8FA6' }}>{c.role_title}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#0F3460' }}>${c.agreed_rate}/hr</div>
              <div style={{ fontSize: 11, color: '#0A2240' }}>
                {c.start_date ? formatDate(c.start_date) : '—'}{c.end_date ? ` – ${formatDate(c.end_date)}` : ''}
              </div>
              <Badge variant={c.status==='ACTIVE'?'ok':c.status==='ONBOARDING'?'navy':'red'}>{c.status.toLowerCase()}</Badge>
              <Badge variant={c.agreement_signed_at?'ok':'warn'}>{c.agreement_signed_at?'Signed':'Pending'}</Badge>
              <Badge variant={c.cfo_approved_at?'ok':'warn'}>{c.cfo_approved_at?'Yes':'Pending'}</Badge>
            </div>
          ))}
        </Card>
      </div>
    </AppShell>
  )
}
