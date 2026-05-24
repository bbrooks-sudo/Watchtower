import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, CardHead, Badge, Avatar, InfoRow, MetricCard, AiFlag, ProgressBar, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'
import Link from 'next/link'
import { notFound } from 'next/navigation'

const STEPS = ['INVITED','ACCOUNT_CREATED','TAX_FORM_UPLOADED','INSURANCE_UPLOADED','AGREEMENT_SIGNED','CFO_APPROVED','COMPLETE']
const STEP_LABELS = ['Profile & tax info','Account created','Tax form uploaded','Insurance uploaded','Agreement signed','CFO approved','Complete']

export default async function ContractorDetailPage({ params }: { params: { id: string } }) {
  const { user } = await requireSession()
  const supabase = await createClient()

  const { data: contractor } = await supabase
    .from('contractors')
    .select('*,users(full_name,email),invoices(id,amount,status,created_at,ai_analysis),weekly_reports(id,hours_worked,status,week_start,summary)')
    .eq('id', params.id)
    .eq('organization_id', user.organization_id)
    .single()

  if (!contractor) notFound()

  const stepIdx = STEPS.indexOf(contractor.onboarding_step)
  const pct = Math.round(((stepIdx + 1) / STEPS.length) * 100)
  const totalPaid = (contractor.invoices || []).filter((i: any) => i.status === 'PAID').reduce((s: number, i: any) => s + i.amount, 0)
  const flagged = (contractor.invoices || []).filter((i: any) => ['FLAGGED','UNDER_REVIEW'].includes(i.status))

  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE','OPERATIONS']}>
      <Topbar title={contractor.users?.full_name || 'Contractor'} subtitle={contractor.role_title}>
        <Link href="/contractors" className="btn btn-ghost btn-sm">← All contractors</Link>
        <Badge variant={contractor.status==='ACTIVE'?'ok':contractor.status==='ONBOARDING'?'navy':'red'}>{contractor.status}</Badge>
      </Topbar>
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
          <MetricCard label="Agreed rate" value={`$${contractor.agreed_rate}/hr`} />
          <MetricCard label="Rate ceiling" value={`$${contractor.rate_ceiling}/hr`} />
          <MetricCard label="Total paid" value={formatCurrency(totalPaid)} success={totalPaid > 0} />
          <MetricCard label="Budget used" value={formatCurrency(contractor.budget_used||0)} sub={contractor.budget_total > 0 ? `of ${formatCurrency(contractor.budget_total)}` : undefined} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, paddingBottom: 14, borderBottom: '0.5px solid #E0E8F0' }}>
                <Avatar name={contractor.users?.full_name || '?'} size={44} />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0A2240' }}>{contractor.users?.full_name}</div>
                  <div style={{ fontSize: 12, color: '#7A8FA6' }}>{contractor.users?.email}</div>
                </div>
              </div>
              <InfoRow label="Role" value={contractor.role_title} />
              <InfoRow label="Department" value={contractor.department || '—'} />
              <InfoRow label="Status" value={<Badge variant={contractor.status==='ACTIVE'?'ok':'navy'}>{contractor.status}</Badge>} />
              {contractor.start_date && <InfoRow label="Start date" value={formatDate(contractor.start_date)} />}
              {contractor.end_date && <InfoRow label="End date" value={formatDate(contractor.end_date)} />}
              {contractor.notes && <InfoRow label="Notes" value={contractor.notes} />}
            </Card>

            <Card>
              <CardHead>CFO approval</CardHead>
              <InfoRow label="Rate ceiling" value={`$${contractor.rate_ceiling}/hr`} />
              <InfoRow label="Budget approved" value={formatCurrency(contractor.budget_total || 0)} />
              <InfoRow label="CFO approved" value={contractor.cfo_approved_at ? <Badge variant="ok">{formatDate(contractor.cfo_approved_at)}</Badge> : <Badge variant="warn">Pending</Badge>} />
              {contractor.cfo_notes && <div style={{ fontSize: 12, color: '#7A8FA6', marginTop: 8, fontStyle: 'italic' }}>&ldquo;{contractor.cfo_notes}&rdquo;</div>}
            </Card>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {contractor.status === 'ONBOARDING' && (
              <Card>
                <CardHead>Onboarding progress <Badge variant="navy">{pct}%</Badge></CardHead>
                <ProgressBar pct={pct} />
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {STEPS.map((s, i) => {
                    const done = i < stepIdx
                    const active = i === stepIdx
                    return (
                      <div key={s} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '7px 0', borderBottom: '0.5px solid #F0F4F8' }}>
                        <div style={{ width: 20, height: 20, borderRadius: '50%', flexShrink: 0, background: done ? '#D4EDDA' : active ? '#0F3460' : '#E8F0F8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: done ? '#155724' : active ? '#fff' : '#7A8FA6', marginTop: 1 }}>
                          {done ? '✓' : i + 1}
                        </div>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: active ? 600 : 400, color: active ? '#0A2240' : done ? '#7A8FA6' : '#7A8FA6' }}>{STEP_LABELS[i]}</div>
                          {active && <div style={{ fontSize: 10, color: '#E8A020', marginTop: 1 }}>In progress</div>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            )}

            <Card>
              <CardHead>Recent invoices</CardHead>
              {!(contractor.invoices?.length) && <EmptyState icon="◈" title="No invoices yet" />}
              {contractor.invoices?.slice(0, 5).map((inv: any) => (
                <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '0.5px solid #F0F4F8' }}>
                  <div style={{ fontSize: 12, color: '#0A2240' }}>{formatDate(inv.created_at)}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#0A2240' }}>{formatCurrency(inv.amount)}</div>
                  <Badge variant={inv.status==='PAID'?'ok':inv.status==='APPROVED'?'ok':inv.status==='FLAGGED'?'warn':'navy'}>{inv.status.toLowerCase()}</Badge>
                </div>
              ))}
            </Card>

            {flagged.length > 0 && (
              <Card>
                <CardHead>AI flags</CardHead>
                {flagged.map((inv: any) => (
                  <AiFlag key={inv.id} title={formatDate(inv.created_at)} detail={inv.ai_analysis || 'Invoice flagged for review'} />
                ))}
              </Card>
            )}
          </div>
        </div>

        <Card>
          <CardHead>Weekly reports</CardHead>
          {!contractor.weekly_reports?.length && <EmptyState icon="☰" title="No reports submitted yet" />}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', borderBottom: '0.5px solid #E0E8F0', paddingBottom: 8, marginBottom: 4 }}>
            {['Week','Hours','Status','Summary',''].map(h => (
              <div key={h} style={{ fontSize: 10, fontWeight: 600, color: '#7A8FA6', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</div>
            ))}
          </div>
          {contractor.weekly_reports?.slice(0,8).map((r: any) => (
            <div key={r.id} style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', padding: '9px 0', borderBottom: '0.5px solid #F0F4F8', alignItems: 'center' }}>
              <div style={{ fontSize: 12, color: '#0A2240' }}>{formatDate(r.week_start)}</div>
              <div style={{ fontSize: 12, color: '#0A2240' }}>{r.hours_worked}h</div>
              <Badge variant={r.status==='APPROVED'?'ok':r.status==='REVISION_REQUESTED'?'red':'warn'}>{r.status.replace(/_/g,' ').toLowerCase()}</Badge>
              <div style={{ fontSize: 11, color: '#7A8FA6', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 10 }}>{r.summary}</div>
              <div></div>
            </div>
          ))}
        </Card>
      </div>
    </AppShell>
  )
}
