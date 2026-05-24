import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, CardHead, Badge, AiFlag, EmptyState, Avatar } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function ApprovalsPage() {
  const { user } = await requireSession()
  const supabase = await createClient()

  const { data: flagged } = await supabase
    .from('invoices')
    .select('*,contractors(agreed_rate,rate_ceiling,users(full_name))')
    .eq('organization_id', user.organization_id)
    .in('status', ['FLAGGED','UNDER_REVIEW'])
    .order('created_at', { ascending: false })

  const { data: pendingContractors } = await supabase
    .from('contractors')
    .select('*,users(full_name,email)')
    .eq('organization_id', user.organization_id)
    .eq('status', 'ONBOARDING')
    .is('cfo_approved_at', null)

  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE']}>
      <Topbar title="Pending approvals">
        <Badge variant={flagged?.length ? 'red' : 'ok'}>{(flagged?.length||0) + (pendingContractors?.length||0)} pending</Badge>
      </Topbar>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {pendingContractors?.length ? (
          <Card>
            <CardHead>Contractor rate approvals <Badge variant="navy">{pendingContractors.length}</Badge></CardHead>
            {pendingContractors.map((c:any) => (
              <div key={c.id} style={{ background:'#E8F0F8',border:'0.5px solid #B5D4F4',borderRadius:8,padding:'12px 14px',marginBottom:10 }}>
                <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:8 }}>
                  <Avatar name={c.users?.full_name||'?'} />
                  <div>
                    <div style={{ fontSize:13,fontWeight:600,color:'#0A2240' }}>{c.users?.full_name}</div>
                    <div style={{ fontSize:11,color:'#7A8FA6' }}>{c.role_title} · {c.department}</div>
                  </div>
                </div>
                <div style={{ fontSize:12,color:'#7A8FA6',marginBottom:10 }}>
                  Proposed: ${c.agreed_rate}/hr · Ceiling: ${c.rate_ceiling}/hr · Budget: {formatCurrency(c.budget_total)}
                </div>
                <div style={{ display:'flex',gap:8 }}>
                  <button className="btn btn-sm btn-green">Approve rate & budget</button>
                  <button className="btn btn-sm btn-ghost">Negotiate</button>
                </div>
              </div>
            ))}
          </Card>
        ) : null}

        <Card>
          <CardHead>Invoice approvals <Badge variant={flagged?.length ? 'warn' : 'ok'}>{flagged?.length||0}</Badge></CardHead>
          {!flagged?.length && <EmptyState icon="✓" title="All clear" subtitle="No invoices awaiting CFO approval." />}
          {flagged?.map((inv:any) => (
            <div key={inv.id} style={{ marginBottom:10 }}>
              <AiFlag
                title={`${inv.contractors?.users?.full_name} — ${formatCurrency(inv.amount)}`}
                detail={inv.ai_analysis || 'Flagged for CFO review'}
                severity={inv.risk_level}
              />
            </div>
          ))}
        </Card>
      </div>
    </AppShell>
  )
}
