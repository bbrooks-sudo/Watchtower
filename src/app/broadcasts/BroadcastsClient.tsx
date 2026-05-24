'use client'
import { useState, useEffect } from 'react'
import { Card, CardHead, Badge, Btn, Label, Avatar, ProgressBar, EmptyState } from '@/components/ui'
import { formatDate } from '@/lib/utils'

export default function BroadcastsClient() {
  const [broadcasts, setBroadcasts] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [tab, setTab] = useState<'list'|'compose'>('list')
  const [form, setForm] = useState({ subject: '', body: '', requiresAck: true })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const fetchBroadcasts = async () => {
    const res = await fetch('/api/broadcasts')
    const data = await res.json()
    setBroadcasts(data.broadcasts || [])
  }

  useEffect(() => { fetchBroadcasts() }, [])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await fetch('/api/broadcasts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    setLoading(false)
    setSuccess(true)
    setForm({ subject: '', body: '', requiresAck: true })
    fetchBroadcasts()
    setTimeout(() => { setSuccess(false); setTab('list') }, 2000)
  }

  return (
    <div style={{ height: 'calc(100vh - 52px)', display: 'flex', flexDirection: 'column' }}>
      {/* Tab bar */}
      <div style={{ padding: '10px 20px', background: '#fff', borderBottom: '0.5px solid #E0E8F0', display: 'flex', gap: 6 }}>
        <button onClick={() => setTab('list')} className={`btn btn-sm ${tab==='list'?'btn-primary':'btn-ghost'}`}>All broadcasts</button>
        <button onClick={() => setTab('compose')} className={`btn btn-sm ${tab==='compose'?'btn-amber':'btn-ghost'}`}>◉ New broadcast</button>
      </div>

      {tab === 'compose' ? (
        <div style={{ padding: 24, maxWidth: 600, overflowY: 'auto' }}>
          {success ? (
            <Card style={{ textAlign: 'center', padding: 48 }}>
              <div style={{ fontSize: 42, marginBottom: 16 }}>◉</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#0A2240' }}>Broadcast sent!</div>
              <div style={{ fontSize: 13, color: '#7A8FA6', marginTop: 8 }}>All active contractors have been notified.</div>
            </Card>
          ) : (
            <Card>
              <CardHead>Compose broadcast</CardHead>
              <form onSubmit={handleSend}>
                <div className="form-group">
                  <Label>Subject</Label>
                  <input value={form.subject} onChange={e => setForm(f=>({...f,subject:e.target.value}))} required placeholder="e.g. Important: updated billing policy" style={{ width:'100%',border:'0.5px solid #E0E8F0',borderRadius:8,padding:'9px 12px',fontSize:13,background:'#F7F6F2',fontFamily:'Inter,sans-serif' }} />
                </div>
                <div className="form-group">
                  <Label>Message</Label>
                  <textarea value={form.body} onChange={e => setForm(f=>({...f,body:e.target.value}))} required placeholder="Write your message to all contractors..." style={{ width:'100%',border:'0.5px solid #E0E8F0',borderRadius:8,padding:'9px 12px',fontSize:13,background:'#F7F6F2',fontFamily:'Inter,sans-serif',height:130,resize:'none',color:'#0A2240' }} />
                </div>
                <div className="form-group" style={{ display:'flex',alignItems:'center',gap:10 }}>
                  <input type="checkbox" id="ack" checked={form.requiresAck} onChange={e => setForm(f=>({...f,requiresAck:e.target.checked}))} style={{ width:16,height:16,cursor:'pointer',accentColor:'#0F3460' }} />
                  <label htmlFor="ack" style={{ fontSize:13,color:'#0A2240',cursor:'pointer' }}>Require acknowledgement from each contractor</label>
                </div>
                <Btn variant="amber" full type="submit" disabled={loading}>
                  {loading ? 'Sending...' : '◉ Send to all active contractors →'}
                </Btn>
              </form>
            </Card>
          )}
        </div>
      ) : (
        <div style={{ display:'flex',flex:1,overflow:'hidden' }}>
          <div style={{ flex:1,overflowY:'auto',padding:20,display:'flex',flexDirection:'column',gap:10 }}>
            {!broadcasts.length && <EmptyState icon="◉" title="No broadcasts yet" subtitle="Send your first broadcast to all contractors." action={<Btn variant="amber" onClick={()=>setTab('compose')}>◉ New broadcast</Btn>} />}
            {broadcasts.map((b:any) => {
              const acked = (b.broadcast_acks||[]).length
              const total = b.total_contractors || 0
              const pct = total > 0 ? Math.round((acked/total)*100) : 0
              return (
                <div key={b.id} onClick={()=>setSelected(selected?.id===b.id?null:b)} style={{ background:'#fff',border:`0.5px solid ${selected?.id===b.id?'#0F3460':'#E0E8F0'}`,borderRadius:10,padding:16,cursor:'pointer' }}>
                  <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8 }}>
                    <div>
                      <div style={{ fontSize:13,fontWeight:600,color:'#0A2240' }}>{b.subject}</div>
                      <div style={{ fontSize:11,color:'#7A8FA6',marginTop:2 }}>{formatDate(b.sent_at)} · {b.users?.full_name}</div>
                    </div>
                    {b.requires_ack && <Badge variant={pct===100?'ok':pct>50?'navy':'warn'}>{acked}/{total} acknowledged</Badge>}
                  </div>
                  <div style={{ fontSize:12,color:'#7A8FA6',marginBottom:b.requires_ack?10:0,lineHeight:1.5 }}>
                    {b.body.slice(0,120)}{b.body.length>120?'...':''}
                  </div>
                  {b.requires_ack && <ProgressBar pct={pct} color={pct===100?'#27AE60':undefined} />}
                </div>
              )
            })}
          </div>

          {selected && (
            <div style={{ width:360,borderLeft:'0.5px solid #E0E8F0',background:'#fff',overflowY:'auto',padding:20,flexShrink:0 }}>
              <div style={{ display:'flex',justifyContent:'space-between',marginBottom:16 }}>
                <div style={{ fontSize:14,fontWeight:700,color:'#0A2240' }}>Acknowledgements</div>
                <button onClick={()=>setSelected(null)} style={{ background:'none',border:'none',fontSize:20,cursor:'pointer',color:'#7A8FA6' }}>×</button>
              </div>
              <div style={{ fontSize:13,fontWeight:600,color:'#0A2240',marginBottom:6 }}>{selected.subject}</div>
              <div style={{ fontSize:12,color:'#7A8FA6',marginBottom:16,lineHeight:1.6 }}>{selected.body}</div>
              <div style={{ fontSize:11,fontWeight:600,color:'#7A8FA6',textTransform:'uppercase',letterSpacing:'0.06em',marginBottom:8 }}>
                Confirmed ({(selected.broadcast_acks||[]).length})
              </div>
              {(selected.broadcast_acks||[]).map((ack:any)=>(
                <div key={ack.id} style={{ display:'flex',alignItems:'center',gap:8,padding:'7px 0',borderBottom:'0.5px solid #F0F4F8' }}>
                  <Avatar name={ack.users?.full_name||'?'} size={24} />
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12,fontWeight:500 }}>{ack.users?.full_name}</div>
                    <div style={{ fontSize:10,color:'#7A8FA6' }}>{formatDate(ack.acked_at)}</div>
                  </div>
                  <div style={{ width:18,height:18,borderRadius:'50%',background:'#D4EDDA',display:'flex',alignItems:'center',justifyContent:'center',fontSize:10,color:'#155724' }}>✓</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
