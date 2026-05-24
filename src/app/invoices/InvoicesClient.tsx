'use client'
import { useState, useEffect } from 'react'
import { Card, Badge, MetricCard, Avatar, AiFlag, Btn, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'

const STATUS_TABS = ['ALL','UNDER_REVIEW','FLAGGED','APPROVED','PAID']

export default function InvoicesClient() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('ALL')
  const [selected, setSelected] = useState<any>(null)
  const [acting, setActing] = useState(false)

  const fetchInvoices = async () => {
    const res = await fetch('/api/invoices')
    const data = await res.json()
    setInvoices(data.invoices || [])
    setLoading(false)
  }

  useEffect(() => { fetchInvoices() }, [])

  const act = async (id: string, action: 'approve'|'reject'|'flag') => {
    setActing(true)
    await fetch(`/api/invoices/${id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ action }) })
    await fetchInvoices()
    setSelected(null)
    setActing(false)
  }

  const filtered = tab==='ALL' ? invoices : invoices.filter(i=>i.status===tab)
  const pending = invoices.filter(i=>['UNDER_REVIEW','FLAGGED'].includes(i.status)).reduce((s:number,i:any)=>s+i.amount,0)
  const flaggedCount = invoices.filter(i=>i.status==='FLAGGED').length
  const approvedCount = invoices.filter(i=>i.status==='APPROVED').length
  const paid = invoices.filter(i=>i.status==='PAID').reduce((s:number,i:any)=>s+i.amount,0)

  return (
    <div style={{ display:'flex', height:'calc(100vh - 52px)', overflow:'hidden' }}>
      <div style={{ flex:1, overflowY:'auto', padding:20, display:'flex', flexDirection:'column', gap:14 }}>
        {flaggedCount > 0 && (
          <div style={{ background:'#FEF3CD',border:'0.5px solid #F5C842',borderRadius:8,padding:'10px 14px',display:'flex',gap:10,alignItems:'center' }}>
            <span style={{ fontSize:16 }}>✦</span>
            <span style={{ fontSize:13,color:'#8A5A00',fontWeight:500 }}>{flaggedCount} invoice{flaggedCount>1?'s':''} flagged by AI — review required</span>
          </div>
        )}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10 }}>
          <MetricCard label="Pending review" value={formatCurrency(pending)} sub={`${invoices.filter(i=>['UNDER_REVIEW','FLAGGED'].includes(i.status)).length} invoices`} />
          <MetricCard label="AI flagged" value={flaggedCount} danger={flaggedCount>0} sub="Needs attention" />
          <MetricCard label="Approved" value={approvedCount} success={approvedCount>0} sub="Ready to pay" />
          <MetricCard label="Total paid" value={formatCurrency(paid)} sub="All time" />
        </div>

        <div style={{ display:'flex',gap:4,background:'#fff',borderRadius:8,padding:4,border:'0.5px solid #E0E8F0',width:'fit-content' }}>
          {STATUS_TABS.map(t=>(
            <button key={t} onClick={()=>setTab(t)} style={{ padding:'5px 12px',borderRadius:6,border:'none',fontSize:11,fontWeight:600,cursor:'pointer',fontFamily:'Inter,sans-serif',background:tab===t?'#0F3460':'transparent',color:tab===t?'#fff':'#7A8FA6',transition:'all 0.15s' }}>
              {t.replace(/_/g,' ')}
            </button>
          ))}
        </div>

        <Card>
          {loading && <div style={{ padding:'30px 0',textAlign:'center',color:'#7A8FA6' }}>Loading invoices...</div>}
          {!loading && !filtered.length && <EmptyState icon="◈" title="No invoices" subtitle="Invoices in this category will appear here." />}
          {filtered.length > 0 && (
            <div style={{ display:'grid',gridTemplateColumns:'2.5fr 1fr 1fr 1fr 1fr 80px',borderBottom:'0.5px solid #E0E8F0',paddingBottom:8,marginBottom:2 }}>
              {['Contractor','Amount','Rate','Date','Status','Actions'].map(h=>(
                <div key={h} style={{ fontSize:10,fontWeight:600,color:'#7A8FA6',textTransform:'uppercase',letterSpacing:'0.06em' }}>{h}</div>
              ))}
            </div>
          )}
          {filtered.map((inv:any)=>(
            <div key={inv.id} onClick={()=>setSelected(selected?.id===inv.id?null:inv)} style={{ display:'grid',gridTemplateColumns:'2.5fr 1fr 1fr 1fr 1fr 80px',padding:'11px 0',borderBottom:'0.5px solid #F0F4F8',alignItems:'center',cursor:'pointer',background:selected?.id===inv.id?'#F7F9FF':undefined }}>
              <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                <Avatar name={inv.contractors?.users?.full_name||'?'} />
                <span style={{ fontSize:12,fontWeight:500,color:'#0A2240' }}>{inv.contractors?.users?.full_name}</span>
              </div>
              <div style={{ fontSize:13,fontWeight:700,color:'#0A2240' }}>{formatCurrency(inv.amount)}</div>
              <div style={{ fontSize:12,color:inv.implied_rate>inv.contractors?.rate_ceiling?'#C0392B':'#7A8FA6' }}>
                {inv.implied_rate?`$${inv.implied_rate.toFixed(0)}/hr`:'—'}
              </div>
              <div style={{ fontSize:11,color:'#7A8FA6' }}>{formatDate(inv.created_at)}</div>
              <Badge variant={inv.status==='PAID'?'ok':inv.status==='APPROVED'?'ok':inv.status==='FLAGGED'?'warn':inv.status==='REJECTED'?'red':'navy'}>
                {inv.status==='UNDER_REVIEW'?'Review':inv.status.toLowerCase()}
              </Badge>
              <div style={{ display:'flex',gap:4 }} onClick={e=>e.stopPropagation()}>
                {['UNDER_REVIEW','FLAGGED'].includes(inv.status) && (
                  <>
                    <Btn small variant="mist" onClick={()=>act(inv.id,'approve')} disabled={acting}>✓</Btn>
                    <Btn small variant="danger" onClick={()=>act(inv.id,'reject')} disabled={acting}>✕</Btn>
                  </>
                )}
              </div>
            </div>
          ))}
        </Card>
      </div>

      {selected && (
        <div style={{ width:340,borderLeft:'0.5px solid #E0E8F0',background:'#fff',overflowY:'auto',padding:20,flexShrink:0 }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18 }}>
            <div style={{ fontSize:14,fontWeight:700,color:'#0A2240' }}>Invoice detail</div>
            <button onClick={()=>setSelected(null)} style={{ background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#7A8FA6' }}>×</button>
          </div>
          <div style={{ marginBottom:18 }}>
            <div style={{ fontSize:28,fontWeight:700,color:'#0A2240' }}>{formatCurrency(selected.amount)}</div>
            <div style={{ fontSize:13,color:'#7A8FA6' }}>{selected.contractors?.users?.full_name}</div>
          </div>
          {[
            ['Status', <Badge key="s" variant={selected.status==='FLAGGED'?'warn':'navy'}>{selected.status.replace(/_/g,' ').toLowerCase()}</Badge>],
            ['Hours worked', `${selected.hours_worked}h`],
            ['Implied rate', selected.implied_rate?`$${selected.implied_rate.toFixed(2)}/hr`:'—'],
            ['Rate ceiling', `$${selected.contractors?.rate_ceiling}/hr`],
            ['Submitted', formatDate(selected.created_at)],
            ['Invoice #', selected.invoice_number||'—'],
          ].map(([l,v]:any)=>(
            <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'0.5px solid #F0F4F8' }}>
              <span style={{ fontSize:12,color:'#7A8FA6' }}>{l}</span>
              <span style={{ fontSize:12,fontWeight:500,color:'#0A2240' }}>{v}</span>
            </div>
          ))}
          {selected.ai_analysis && (
            <div style={{ marginTop:16 }}>
              <div style={{ fontSize:11,fontWeight:600,color:'#7A8FA6',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:8 }}>AI analysis</div>
              <AiFlag title="Watchtower AI" detail={selected.ai_analysis} />
            </div>
          )}
          {['UNDER_REVIEW','FLAGGED'].includes(selected.status) && (
            <div style={{ marginTop:16,display:'flex',flexDirection:'column',gap:8 }}>
              <Btn variant="green" full onClick={()=>act(selected.id,'approve')} disabled={acting}>✓ Approve invoice</Btn>
              <Btn variant="danger" full onClick={()=>act(selected.id,'reject')} disabled={acting}>Request revision</Btn>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
