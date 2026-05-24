import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, CardHead, MetricCard, Badge, AiFlag, ProgressBar, EmptyState, InfoRow } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function CFOPage() {
  const { user } = await requireSession()
  const orgId = user.organization_id
  const supabase = await createClient()

  const [
    { data: invoiceStats },
    { data: flagged },
    { data: contractors },
    { data: pendingContractors },
  ] = await Promise.all([
    supabase.from('invoices').select('amount,status').eq('organization_id', orgId),
    supabase.from('invoices').select('id,amount,status,ai_analysis,ai_flags,created_at,contractors(rate_ceiling,users(full_name))').eq('organization_id', orgId).in('status', ['FLAGGED','UNDER_REVIEW']).order('created_at', { ascending: false }).limit(5),
    supabase.from('contractors').select('department,budget_used,budget_total,agreed_rate,rate_ceiling,status').eq('organization_id', orgId).eq('status', 'ACTIVE'),
    supabase.from('contractors').select('id,role_title,agreed_rate,rate_ceiling,budget_total,cfo_approved_at,users(full_name)').eq('organization_id', orgId).eq('status', 'ONBOARDING').is('cfo_approved_at', null).limit(5),
  ])

  const all = invoiceStats || []
  const totalSpend = all.filter(i => ['APPROVED','PAID'].includes(i.status)).reduce((s,i:any) => s+i.amount, 0)
  const paidSpend = all.filter(i => i.status === 'PAID').reduce((s,i:any) => s+i.amount, 0)
  const pendingSpend = all.filter(i => ['UNDER_REVIEW','FLAGGED'].includes(i.status)).reduce((s,i:any) => s+i.amount, 0)

  const deptMap: Record<string, { used: number; total: number }> = {}
  ;(contractors || []).forEach((c: any) => {
    const d = c.department || 'General'
    if (!deptMap[d]) deptMap[d] = { used: 0, total: 0 }
    deptMap[d].used += c.budget_used || 0
    deptMap[d].total += c.budget_total || 0
  })
  const depts = Object.entries(deptMap).sort((a,b) => b[1].used - a[1].used)
  const maxUsed = depts[0]?.[1].used || 1

  const within = (contractors||[]).filter((c:any) => c.agreed_rate <= c.rate_ceiling)
  const over = (contractors||[]).filter((c:any) => c.agreed_rate > c.rate_ceiling)

  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE']}>
      <Topbar title="CFO portal">
        <Link href="/cfo/spend" className="btn btn-sm btn-ghost">Spend analytics →</Link>
        <button className="btn btn-sm btn-primary">Export report</button>
      </Topbar>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
          <MetricCard label="Total approved spend" value={formatCurrency(totalSpend)} sub="YTD 2026" />
          <MetricCard label="Paid out" value={formatCurrency(paidSpend)} sub="All time" success={paidSpend > 0} />
          <MetricCard label="Pending approval" value={formatCurrency(pendingSpend)} sub={`${all.filter(i=>['UNDER_REVIEW','FLAGGED'].includes(i.status)).length} invoices`} />
          <MetricCard label="Active contractors" value={(contractors||[]).length} sub={`${over.length > 0 ? over.length + ' over ceiling' : 'All within ceiling'}`} danger={over.length > 0} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Card>
            <CardHead>Pending CFO approvals <Badge variant={pendingContractors?.length ? 'red' : 'ok'}>{pendingContractors?.length || 0}</Badge></CardHead>
            {!pendingContractors?.length && <EmptyState icon="✓" title="All caught up" subtitle="No contractors awaiting CFO approval." />}
            {pendingContractors?.map((c:any) => (
              <div key={c.id} style={{ background: '#E8F0F8', border: '0.5px solid #B5D4F4', borderRadius: 8, padding: '10px 12px', marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#0F3460', marginBottom: 3 }}>New contractor — {c.users?.full_name}</div>
                <div style={{ fontSize: 11, color: '#7A8FA6' }}>{c.role_title} · ${c.agreed_rate}/hr proposed · Ceiling: ${c.rate_ceiling}/hr · Budget: {formatCurrency(c.budget_total)}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button className="btn btn-sm btn-green">Approve</button>
                  <button className="btn btn-sm btn-ghost">Negotiate</button>
                </div>
              </div>
            ))}
          </Card>

          <Card>
            <CardHead>AI flagged invoices <span style={{ color: '#E8A020' }}>✦</span></CardHead>
            {!flagged?.length && <EmptyState icon="✦" title="All clear" subtitle="No flagged invoices need CFO attention." />}
            {flagged?.map((inv:any) => (
              <AiFlag key={inv.id} title={`${inv.contractors?.users?.full_name} — ${formatCurrency(inv.amount)}`} detail={inv.ai_analysis || 'Flagged for review'} />
            ))}
            <div style={{ marginTop: 8 }}><Link href="/invoices" style={{ fontSize: 12, color: '#0F3460', fontWeight: 500 }}>Review all invoices →</Link></div>
          </Card>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Card>
            <CardHead>Spend by department</CardHead>
            {!depts.length && <EmptyState icon="◈" title="No data yet" />}
            {depts.map(([dept, { used, total }]) => (
              <div key={dept} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 12, color: '#0A2240' }}>{dept}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#0F3460' }}>{formatCurrency(used)} {total > 0 && <span style={{ fontSize: 10, color: '#7A8FA6', fontWeight: 400 }}>/ {formatCurrency(total)}</span>}</span>
                </div>
                <ProgressBar pct={(used / maxUsed) * 100} color={total > 0 && used > total * 0.9 ? '#C0392B' : undefined} />
              </div>
            ))}
          </Card>
          <Card>
            <CardHead>Rate ceiling compliance</CardHead>
            <InfoRow label="Within ceiling" value={<Badge variant="ok">{within.length} contractors</Badge>} />
            <InfoRow label="At or over ceiling" value={<Badge variant={over.length>0?'red':'ok'}>{over.length} contractors</Badge>} />
            <InfoRow label="Avg rate" value={`$${contractors?.length ? Math.round((contractors as any[]).reduce((s,c)=>s+c.agreed_rate,0)/contractors.length) : 0}/hr`} />
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
