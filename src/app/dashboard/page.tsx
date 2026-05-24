import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, CardHead, MetricCard, Badge, AiFlag, Avatar, ProgressBar, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function DashboardPage() {
  const { user } = await requireSession()
  const orgId = user.organization_id
  const supabase = await createClient()

  const weekStart = new Date()
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1)
  weekStart.setHours(0,0,0,0)

  const [
    { count: activeCount },
    { count: onboardingCount },
    { data: recentReports },
    { data: flaggedInvoices },
    { data: onboardingList },
    { data: contractors },
    { data: pendingInvoices },
  ] = await Promise.all([
    supabase.from('contractors').select('*', { count: 'exact', head: true }).eq('organization_id', orgId).eq('status', 'ACTIVE'),
    supabase.from('contractors').select('*', { count: 'exact', head: true }).eq('organization_id', orgId).eq('status', 'ONBOARDING'),
    supabase.from('weekly_reports').select('id,hours_worked,status,week_start,contractor_id,contractors(id,role_title,users(full_name)),invoices(amount)').eq('organization_id', orgId).gte('week_start', weekStart.toISOString()).order('created_at', { ascending: false }).limit(6),
    supabase.from('invoices').select('id,amount,status,ai_analysis,contractor_id,contractors(users(full_name))').eq('organization_id', orgId).in('status', ['FLAGGED','UNDER_REVIEW']).order('created_at', { ascending: false }).limit(3),
    supabase.from('contractors').select('id,onboarding_step,role_title,users(full_name)').eq('organization_id', orgId).eq('status', 'ONBOARDING').limit(4),
    supabase.from('contractors').select('department,budget_used').eq('organization_id', orgId).eq('status', 'ACTIVE'),
    supabase.from('invoices').select('amount').eq('organization_id', orgId).in('status', ['SUBMITTED','UNDER_REVIEW','FLAGGED']),
  ])

  const pendingAmount = (pendingInvoices || []).reduce((s: number, i: any) => s + (i.amount || 0), 0)
  const STEPS = ['INVITED','ACCOUNT_CREATED','TAX_FORM_UPLOADED','INSURANCE_UPLOADED','AGREEMENT_SIGNED','CFO_APPROVED','COMPLETE']

  const deptMap: Record<string, number> = {}
  ;(contractors || []).forEach((c: any) => {
    const dept = c.department || 'General'
    deptMap[dept] = (deptMap[dept] || 0) + (c.budget_used || 0)
  })
  const depts = Object.entries(deptMap).sort((a, b) => b[1] - a[1]).slice(0, 4)
  const maxAmt = depts[0]?.[1] || 1

  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE','OPERATIONS']}>
      <Topbar title={`Dashboard — week of ${formatDate(weekStart)}`}>
        <Link href="/onboarding" className="btn btn-amber btn-sm">+ Invite contractor</Link>
      </Topbar>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
          <MetricCard label="Active contractors" value={activeCount || 0} sub={`+${onboardingCount || 0} onboarding`} />
          <MetricCard label="Reports this week" value={`${recentReports?.length || 0}/${activeCount || 0}`} sub={`${Math.max(0,(activeCount||0)-(recentReports?.length||0))} outstanding`} />
          <MetricCard label="Invoices pending" value={formatCurrency(pendingAmount)} sub={`${(pendingInvoices||[]).length} invoices`} />
          <MetricCard label="AI flags" value={flaggedInvoices?.length || 0} sub="Needs review" danger={(flaggedInvoices?.length||0)>0} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Card>
            <CardHead>Reports this week <Badge variant="navy">Live</Badge></CardHead>
            {!recentReports?.length && <EmptyState icon="☰" title="No reports yet" subtitle="Reports submitted this week will appear here." />}
            {recentReports?.map((r: any) => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: '0.5px solid #F0F4F8' }}>
                <Avatar name={r.contractors?.users?.full_name || '?'} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#0A2240' }}>{r.contractors?.users?.full_name}</div>
                  <div style={{ fontSize: 11, color: '#7A8FA6' }}>{r.hours_worked}h · {formatCurrency(r.invoices?.[0]?.amount || 0)}</div>
                </div>
                <Badge variant={r.status==='APPROVED'?'ok':r.status==='REVISION_REQUESTED'?'red':'warn'}>
                  {r.status.replace(/_/g,' ').toLowerCase()}
                </Badge>
              </div>
            ))}
            <div style={{ marginTop: 10 }}><Link href="/reports" style={{ fontSize: 12, color: '#0F3460', fontWeight: 500 }}>View all reports →</Link></div>
          </Card>

          <Card>
            <CardHead>AI invoice review <span style={{ color: '#E8A020' }}>✦</span></CardHead>
            {!flaggedInvoices?.length && <EmptyState icon="✦" title="All clear" subtitle="No flagged invoices this week." />}
            {flaggedInvoices?.map((inv: any) => (
              <AiFlag key={inv.id} title={inv.contractors?.users?.full_name || 'Unknown'} detail={inv.ai_analysis || 'Invoice flagged for manual review.'} />
            ))}
            <div style={{ marginTop: 8 }}><Link href="/invoices" style={{ fontSize: 12, color: '#0F3460', fontWeight: 500 }}>Review all →</Link></div>
          </Card>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {(onboardingList?.length||0) > 0 && (
            <Card>
              <CardHead>Onboarding pipeline <Badge variant="navy">{onboardingList?.length} in progress</Badge></CardHead>
              {onboardingList?.map((c: any) => {
                const idx = STEPS.indexOf(c.onboarding_step)
                const pct = Math.round(((idx+1)/STEPS.length)*100)
                return (
                  <div key={c.id} style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <Avatar name={c.users?.full_name || '?'} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 500 }}>{c.users?.full_name}</div>
                        <div style={{ fontSize: 11, color: '#7A8FA6' }}>{c.role_title} · Step {idx+1}/7</div>
                      </div>
                      <Badge variant="navy">{pct}%</Badge>
                    </div>
                    <ProgressBar pct={pct} />
                  </div>
                )
              })}
              <Link href="/onboarding" style={{ fontSize: 12, color: '#0F3460', fontWeight: 500 }}>Manage onboarding →</Link>
            </Card>
          )}
          <Card>
            <CardHead>Spend by department</CardHead>
            {!depts.length && <EmptyState icon="◈" title="No spend data" subtitle="Paid invoices will populate this chart." />}
            {depts.map(([dept, amt]) => (
              <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: '#0A2240', width: 90, flexShrink: 0 }}>{dept}</div>
                <div style={{ flex: 1 }}><ProgressBar pct={(amt/maxAmt)*100} /></div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#0F3460', width: 54, textAlign: 'right' }}>{formatCurrency(amt)}</div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
