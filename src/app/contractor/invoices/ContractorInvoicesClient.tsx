'use client'
import { useState, useEffect } from 'react'
import { Card, CardHead, MetricCard, Badge, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function ContractorInvoicesClient() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/invoices/mine').then(r=>r.json()).then(d=>{ setInvoices(d.invoices||[]); setLoading(false) })
  }, [])

  const total = invoices.reduce((s,i)=>s+i.amount,0)
  const pending = invoices.filter(i=>['UNDER_REVIEW','FLAGGED','SUBMITTED'].includes(i.status)).reduce((s,i)=>s+i.amount,0)
  const paid = invoices.filter(i=>i.status==='PAID').reduce((s,i)=>s+i.amount,0)

  return (
    <div style={{ padding:20,display:'flex',flexDirection:'column',gap:14 }}>
      <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10 }}>
        <MetricCard label="Total invoiced" value={formatCurrency(total)} sub="All time" />
        <MetricCard label="Pending payment" value={formatCurrency(pending)} sub="Under review" />
        <MetricCard label="Paid out" value={formatCurrency(paid)} success={paid>0} />
      </div>
      <Card>
        <CardHead>Invoice history</CardHead>
        {loading && <div style={{ textAlign:'center',color:'#7A8FA6',padding:30 }}>Loading...</div>}
        {!loading && !invoices.length && <EmptyState icon="◈" title="No invoices yet" subtitle="Invoices appear here after you submit your weekly report." />}
        {invoices.map((inv:any)=>(
          <div key={inv.id} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:'0.5px solid #F0F4F8' }}>
            <div>
              <div style={{ fontSize:12,fontWeight:500,color:'#0A2240' }}>{formatDate(inv.created_at)}</div>
              <div style={{ fontSize:11,color:'#7A8FA6' }}>{inv.hours_worked}h worked</div>
            </div>
            <div style={{ display:'flex',gap:10,alignItems:'center' }}>
              <span style={{ fontSize:14,fontWeight:700,color:'#0A2240' }}>{formatCurrency(inv.amount)}</span>
              <Badge variant={inv.status==='PAID'?'ok':inv.status==='APPROVED'?'ok':inv.status==='FLAGGED'?'warn':inv.status==='REJECTED'?'red':'navy'}>
                {inv.status.replace(/_/g,' ').toLowerCase()}
              </Badge>
            </div>
          </div>
        ))}
      </Card>
    </div>
  )
}
