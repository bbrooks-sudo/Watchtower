'use client'
import { useState, useEffect } from 'react'
import { Card, CardHead, InfoRow, Badge, ProgressBar } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function ContractorContractClient() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch('/api/contractor/me').then(r=>r.json()).then(setData)
  }, [])

  const c = data?.contractor
  if (!c) return <div style={{ padding:40,textAlign:'center',color:'#7A8FA6' }}>Loading your contract...</div>

  const pct = c.budget_total > 0 ? Math.round((c.budget_used/c.budget_total)*100) : 0

  return (
    <div style={{ padding:20,maxWidth:560,display:'flex',flexDirection:'column',gap:14 }}>
      <Card>
        <CardHead>Contract details <Badge variant={c.status==='ACTIVE'?'ok':'navy'}>{c.status.toLowerCase()}</Badge></CardHead>
        <InfoRow label="Role" value={c.role_title} />
        <InfoRow label="Department" value={c.department||'—'} />
        <InfoRow label="Agreed rate" value={<span style={{ fontWeight:700,color:'#0F3460' }}>${c.agreed_rate}/hr</span>} />
        <InfoRow label="Rate ceiling" value={`$${c.rate_ceiling}/hr`} />
        {c.start_date && <InfoRow label="Start date" value={formatDate(c.start_date)} />}
        {c.end_date && <InfoRow label="End date" value={formatDate(c.end_date)} />}
        <InfoRow label="CFO approved" value={c.cfo_approved_at?<Badge variant="ok">{formatDate(c.cfo_approved_at)}</Badge>:<Badge variant="warn">Pending</Badge>} />
        {c.notes && <InfoRow label="Notes" value={c.notes} />}
      </Card>
      {c.budget_total > 0 && (
        <Card>
          <CardHead>Budget tracker</CardHead>
          <div style={{ display:'flex',justifyContent:'space-between',marginBottom:10 }}>
            <span style={{ fontSize:13,color:'#7A8FA6' }}>Used</span>
            <span style={{ fontSize:13,fontWeight:700,color:pct>90?'#C0392B':'#0A2240' }}>{formatCurrency(c.budget_used||0)} of {formatCurrency(c.budget_total)}</span>
          </div>
          <ProgressBar pct={pct} color={pct>90?'#C0392B':pct>75?'#E8A020':undefined} />
          <div style={{ fontSize:13,color:'#27AE60',fontWeight:600,marginTop:8 }}>
            {formatCurrency((c.budget_total||0)-(c.budget_used||0))} remaining
          </div>
        </Card>
      )}
    </div>
  )
}
