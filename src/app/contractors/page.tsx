import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, Badge, Avatar, EmptyState } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'

export default async function ContractorsPage() {
  const session = await requireSession()
  const supabase = await createClient()
  const { data: contractors } = await supabase
    .from('contractors')
    .select('*, users(*), invoices(amount, status)')
    .eq('organization_id', session.user.organization_id)
    .order('created_at', { ascending: false })

  const rows = contractors || []
  return (
    <AppShell allowedRoles={['COMPANY_ADMIN','FINANCE','OPERATIONS','SUPER_ADMIN']}>
      <Topbar title="Contractors">
        <Link href="/onboarding" className="btn btn-amber btn-sm">+ Add contractor</Link>
      </Topbar>
      <div style={{padding:20}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:20}}>
          {[['Active',rows.filter(c=>c.status==='ACTIVE').length],['Onboarding',rows.filter(c=>c.status==='ONBOARDING').length],['Inactive',rows.filter(c=>c.status==='INACTIVE').length],['Total',rows.length]].map(([l,v])=>(
            <div key={String(l)} style={{background:'#fff',borderRadius:10,padding:'14px 16px',border:'0.5px solid #E0E8F0'}}>
              <div style={{fontSize:10,color:'#7A8FA6',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:4}}>{l}</div>
              <div style={{fontSize:26,fontWeight:600,color:'#0A2240'}}>{v}</div>
            </div>
          ))}
        </div>
        <Card>
          {rows.length === 0 ? <EmptyState icon="◎" title="No contractors yet" subtitle="Invite your first contractor to get started." action={<Link href="/onboarding" className="btn btn-amber btn-sm">Invite contractor</Link>} /> : (
            <table style={{width:'100%',borderCollapse:'collapse'}}>
              <thead>
                <tr>{['Contractor','Role','Rate','Ceiling','Status','YTD paid'].map(h=>(
                  <th key={h} style={{textAlign:'left',fontSize:10,fontWeight:600,color:'#7A8FA6',textTransform:'uppercase',letterSpacing:'0.07em',paddingBottom:10,borderBottom:'0.5px solid #E0E8F0'}}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {rows.map((c:any)=>{
                  const paid = (c.invoices||[]).filter((i:any)=>i.status==='PAID').reduce((s:number,i:any)=>s+i.amount,0)
                  return (
                    <tr key={c.id} style={{borderBottom:'0.5px solid #F0F4F8',cursor:'pointer'}} onClick={()=>{}}>
                      <td style={{padding:'10px 0'}}><div style={{display:'flex',alignItems:'center',gap:8}}><Avatar name={c.users?.full_name||''}/><div><div style={{fontSize:12,fontWeight:600,color:'#0A2240'}}>{c.users?.full_name}</div><div style={{fontSize:10,color:'#7A8FA6'}}>{c.users?.email}</div></div></div></td>
                      <td style={{padding:'10px 0',fontSize:12,color:'#7A8FA6'}}>{c.role_title}</td>
                      <td style={{padding:'10px 0',fontSize:12,fontWeight:600,color:'#0F3460'}}>${c.agreed_rate}/hr</td>
                      <td style={{padding:'10px 0',fontSize:12,color:'#0A2240'}}>${c.rate_ceiling}/hr</td>
                      <td style={{padding:'10px 0'}}><Badge status={c.status}>{c.status.toLowerCase()}</Badge></td>
                      <td style={{padding:'10px 0',fontSize:12,fontWeight:500}}>{formatCurrency(paid)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </AppShell>
  )
}
