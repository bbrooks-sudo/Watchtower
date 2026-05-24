import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Card, Badge, Avatar, ProgressBar, EmptyState } from '@/components/ui'
import Link from 'next/link'

const STEPS = ['INVITED','ACCOUNT_CREATED','TAX_FORM_UPLOADED','INSURANCE_UPLOADED','AGREEMENT_SIGNED','CFO_APPROVED','COMPLETE']
const STEP_LABELS = ['Invited','Account created','Tax form','Insurance','Agreement signed','CFO approved','Complete']

export default async function OnboardingPage() {
  const session = await requireSession()
  const supabase = await createClient()
  const { data } = await supabase
    .from('contractors')
    .select('*, users(*)')
    .eq('organization_id', session.user.organization_id)
    .in('status', ['ONBOARDING'])
    .order('created_at', { ascending: false })

  const contractors = data || []

  return (
    <AppShell allowedRoles={['COMPANY_ADMIN','FINANCE','OPERATIONS','SUPER_ADMIN']}>
      <Topbar title="Onboarding pipeline">
        <Link href="/onboarding/new" className="btn btn-amber btn-sm">+ New contractor</Link>
      </Topbar>
      <div style={{padding:20}}>
        {contractors.length===0 ? (
          <EmptyState icon="⊕" title="No contractors onboarding" subtitle="Invite a new contractor to start the onboarding process." action={<Link href="/onboarding/new" className="btn btn-amber">Invite contractor</Link>} />
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:14}}>
            {contractors.map((c:any)=>{
              const stepIdx = STEPS.indexOf(c.onboarding_step)
              const pct = Math.round(((stepIdx+1)/STEPS.length)*100)
              return (
                <Card key={c.id}>
                  <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}>
                    <Avatar name={c.users?.full_name||''} size={38} />
                    <div style={{flex:1}}>
                      <div style={{fontSize:14,fontWeight:600,color:'#0A2240'}}>{c.users?.full_name}</div>
                      <div style={{fontSize:12,color:'#7A8FA6'}}>{c.role_title} · {c.users?.email}</div>
                    </div>
                    <Badge variant="navy">{pct}% complete</Badge>
                  </div>
                  <ProgressBar pct={pct} />
                  <div style={{display:'flex',gap:0,marginTop:14,position:'relative'}}>
                    {STEPS.map((s,i)=>{
                      const done = i<stepIdx; const active = i===stepIdx
                      return (
                        <div key={s} style={{flex:1,textAlign:'center'}}>
                          <div style={{width:20,height:20,borderRadius:'50%',background:done?'#D4EDDA':active?'#0F3460':'#E8F0F8',border:`2px solid ${done?'#27AE60':active?'#0F3460':'#E0E8F0'}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:700,color:done?'#155724':active?'#fff':'#7A8FA6',margin:'0 auto 4px'}}>
                            {done?'✓':i+1}
                          </div>
                          <div style={{fontSize:9,color:active?'#0F3460':done?'#155724':'#7A8FA6',fontWeight:active?600:400,lineHeight:1.3}}>{STEP_LABELS[i]}</div>
                        </div>
                      )
                    })}
                  </div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginTop:16}}>
                    <div style={{background:'#F7F6F2',borderRadius:7,padding:'10px 12px'}}><div style={{fontSize:9,color:'#7A8FA6',marginBottom:2}}>AGREED RATE</div><div style={{fontSize:14,fontWeight:600,color:'#0F3460'}}>${c.agreed_rate}/hr</div></div>
                    <div style={{background:'#F7F6F2',borderRadius:7,padding:'10px 12px'}}><div style={{fontSize:9,color:'#7A8FA6',marginBottom:2}}>RATE CEILING</div><div style={{fontSize:14,fontWeight:600,color:'#0A2240'}}>${c.rate_ceiling}/hr</div></div>
                    <div style={{background:'#F7F6F2',borderRadius:7,padding:'10px 12px'}}><div style={{fontSize:9,color:'#7A8FA6',marginBottom:2}}>BUDGET</div><div style={{fontSize:14,fontWeight:600,color:'#0A2240'}}>${c.budget_total?.toLocaleString()}</div></div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </AppShell>
  )
}
