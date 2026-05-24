import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, CardHead, MetricCard, Badge, Avatar, EmptyState } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'

export default async function SpendAnalyticsPage() {
  const session = await requireSession()
  const supabase = await createClient()
  const orgId = session.user.organization_id
  const year = new Date().getFullYear()

  const [ytdRes, invoicesRes, contractorsRes] = await Promise.all([
    supabase.from('invoices').select('amount, status, created_at, contractors(department, users(full_name))').eq('organization_id', orgId).gte('created_at', `${year}-01-01`),
    supabase.from('invoices').select('amount, status, created_at').eq('organization_id', orgId).gte('created_at', `${year}-01-01`).in('status', ['PAID', 'APPROVED', 'EXPORTED']),
    supabase.from('contractors').select('*, users(*), invoices(amount, status, created_at)').eq('organization_id', orgId).eq('status', 'ACTIVE'),
  ])

  const allInvoices = ytdRes.data || []
  const paid = invoicesRes.data || []
  const contractors = contractorsRes.data || []

  const ytd = paid.reduce((s: number, i: any) => s + i.amount, 0)
  const totalPending = allInvoices.filter((i: any) => ['UNDER_REVIEW', 'FLAGGED', 'SUBMITTED'].includes(i.status)).reduce((s: number, i: any) => s + i.amount, 0)
  const flaggedAmt = allInvoices.filter((i: any) => i.status === 'FLAGGED').reduce((s: number, i: any) => s + i.amount, 0)

  // Monthly spend
  const monthlySpend: Record<number, number> = {}
  paid.forEach((i: any) => {
    const m = new Date(i.created_at).getMonth()
    monthlySpend[m] = (monthlySpend[m] || 0) + i.amount
  })
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const maxMonthly = Math.max(...Object.values(monthlySpend), 1)

  // Dept spend
  const deptSpend: Record<string, number> = {}
  allInvoices.forEach((i: any) => {
    if (!['PAID','APPROVED','EXPORTED'].includes(i.status)) return
    const dept = (i.contractors?.department) || 'Other'
    deptSpend[dept] = (deptSpend[dept] || 0) + i.amount
  })

  // Contractor spend ranking
  const contractorSpend = contractors.map((c: any) => ({
    name: c.users?.full_name || '',
    role: c.role_title,
    ytd: (c.invoices || []).filter((i: any) => ['PAID','APPROVED','EXPORTED'].includes(i.status)).reduce((s: number, i: any) => s + i.amount, 0),
    pending: (c.invoices || []).filter((i: any) => ['UNDER_REVIEW','FLAGGED'].includes(i.status)).reduce((s: number, i: any) => s + i.amount, 0),
  })).sort((a: any, b: any) => b.ytd - a.ytd)

  const maxContractor = contractorSpend.length > 0 ? contractorSpend[0].ytd : 1

  return (
    <AppShell allowedRoles={['COMPANY_ADMIN','FINANCE','SUPER_ADMIN']}>
      <Topbar title="Spend analytics" subtitle={`${year} year to date`}>
        <button className="btn btn-mist btn-sm">Export CSV</button>
      </Topbar>
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:16}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12}}>
          <MetricCard label="YTD spend" value={formatCurrency(ytd)} sub="Paid & approved" />
          <MetricCard label="Pending" value={formatCurrency(totalPending)} sub="Awaiting approval" />
          <MetricCard label="Flagged spend" value={formatCurrency(flaggedAmt)} danger={flaggedAmt>0} sub="AI flagged" />
          <MetricCard label="Active contractors" value={contractors.length} />
        </div>

        {/* Monthly chart */}
        <Card>
          <CardHead>Monthly spend — {year}</CardHead>
          <div style={{display:'flex',gap:4,alignItems:'flex-end',height:120,padding:'0 4px'}}>
            {months.map((m,i)=>{
              const amt = monthlySpend[i] || 0
              const h = maxMonthly > 0 ? Math.round((amt/maxMonthly)*100) : 0
              const isCurrent = i === new Date().getMonth()
              return (
                <div key={m} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
                  <div style={{fontSize:9,color:'#7A8FA6',fontWeight:amt>0?600:400}}>{amt>0?`$${(amt/1000).toFixed(0)}k`:''}</div>
                  <div style={{width:'100%',background:isCurrent?'#E8A020':'#0F3460',borderRadius:'3px 3px 0 0',height:`${Math.max(h,2)}%`,minHeight:4,transition:'height 0.3s'}} title={`${m}: ${formatCurrency(amt)}`} />
                  <div style={{fontSize:9,color:isCurrent?'#E8A020':'#7A8FA6',fontWeight:isCurrent?700:400}}>{m}</div>
                </div>
              )
            })}
          </div>
        </Card>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          {/* By department */}
          <Card>
            <CardHead>By department</CardHead>
            {Object.keys(deptSpend).length===0 ? <EmptyState icon="◈" title="No data" subtitle="Paid invoices will appear here." /> : Object.entries(deptSpend).sort((a,b)=>b[1]-a[1]).map(([dept,amt])=>(
              <div key={dept} style={{display:'flex',alignItems:'center',gap:10,marginBottom:14}}>
                <div style={{fontSize:12,color:'#0A2240',width:90,flexShrink:0}}>{dept}</div>
                <div style={{flex:1,height:6,background:'#E8F0F8',borderRadius:3}}>
                  <div style={{width:`${(amt/Math.max(...Object.values(deptSpend)))*100}%`,height:'100%',background:'#0F3460',borderRadius:3}} />
                </div>
                <div style={{fontSize:12,fontWeight:600,width:64,textAlign:'right'}}>{formatCurrency(amt)}</div>
              </div>
            ))}
          </Card>

          {/* Top contractors */}
          <Card>
            <CardHead>Top contractors by spend</CardHead>
            {contractorSpend.length===0 ? <EmptyState icon="◎" title="No spend data" /> : contractorSpend.slice(0,6).map((c:any,i:number)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'9px 0',borderBottom:'0.5px solid #F0F4F8'}}>
                <div style={{width:18,fontSize:11,color:'#7A8FA6',fontWeight:600,textAlign:'right',flexShrink:0}}>#{i+1}</div>
                <Avatar name={c.name} size={28} />
                <div style={{flex:1}}>
                  <div style={{fontSize:12,fontWeight:600}}>{c.name}</div>
                  <div style={{height:3,background:'#E8F0F8',borderRadius:2,marginTop:4}}>
                    <div style={{width:`${maxContractor>0?(c.ytd/maxContractor)*100:0}%`,height:'100%',background:'#0F3460',borderRadius:2}} />
                  </div>
                </div>
                <div style={{textAlign:'right'}}>
                  <div style={{fontSize:12,fontWeight:700}}>{formatCurrency(c.ytd)}</div>
                  {c.pending>0&&<div style={{fontSize:10,color:'#E8A020'}}>{formatCurrency(c.pending)} pending</div>}
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
