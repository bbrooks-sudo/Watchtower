'use client'
import { useState, useCallback, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { Card, CardHead, Badge, Btn, Label, InfoRow, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'

export default function ContractorReportClient() {
  const [summary, setSummary] = useState('')
  const [hours, setHours] = useState('')
  const [amount, setAmount] = useState('')
  const [deliverables, setDeliverables] = useState([''])
  const [uploading, setUploading] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<{ url: string; name: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [contractorInfo, setContractorInfo] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/contractor/me').then(r => r.json()).then(d => {
      setContractorInfo(d.contractor)
      setHistory(d.reports || [])
    })
  }, [])

  const onDrop = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('bucket', 'reports')
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    setUploading(false)
    if (data.url) setUploadedFile({ url: data.url, name: file.name })
    else setError('Upload failed: ' + (data.error || 'Unknown error'))
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf':[], 'application/msword':[], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':[], 'application/vnd.ms-excel':[], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':[] },
    maxFiles: 1,
  })

  const handleSubmit = async () => {
    if (!summary || !hours || !amount) { setError('Please fill in all required fields.'); return }
    const h = parseFloat(hours)
    const a = parseFloat(amount.replace(/,/g,''))
    if (isNaN(h) || h <= 0) { setError('Enter valid hours worked.'); return }
    if (isNaN(a) || a <= 0) { setError('Enter a valid invoice amount.'); return }

    setSubmitting(true)
    setError('')
    const now = new Date()
    const weekStart = new Date(now)
    weekStart.setDate(now.getDate() - now.getDay() + 1)
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)

    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weekStart:weekStart.toISOString(), weekEnd:weekEnd.toISOString(), summary, deliverables:deliverables.filter(Boolean), hoursWorked:h, invoiceAmount:a, fileUrl:uploadedFile?.url, fileName:uploadedFile?.name }),
    })
    setSubmitting(false)
    if (res.ok) {
      setSubmitted(true)
      fetch('/api/contractor/me').then(r=>r.json()).then(d=>setHistory(d.reports||[]))
    } else {
      const d = await res.json()
      setError(d.error || 'Submission failed. Please try again.')
    }
  }

  const now = new Date()
  const weekStart = new Date(now); weekStart.setDate(now.getDate()-now.getDay()+1)
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate()+6)
  const fmt = (d: Date) => d.toLocaleDateString('en-US',{month:'short',day:'numeric'})

  if (submitted) return (
    <div style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:40 }}>
      <div style={{ textAlign:'center',maxWidth:400 }}>
        <div style={{ width:72,height:72,background:'#D4EDDA',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:34,margin:'0 auto 20px' }}>✓</div>
        <div style={{ fontSize:22,fontWeight:700,color:'#0A2240',marginBottom:10 }}>Report submitted!</div>
        <div style={{ fontSize:13,color:'#7A8FA6',lineHeight:1.7,marginBottom:28 }}>
          Your report and invoice are under AI review. Your manager will be notified once processing is complete.
        </div>
        <Btn variant="amber" onClick={()=>{ setSubmitted(false); setSummary(''); setHours(''); setAmount(''); setDeliverables(['']); setUploadedFile(null) }}>
          Submit next week&apos;s report
        </Btn>
      </div>
    </div>
  )

  const inp: React.CSSProperties = { width:'100%',border:'0.5px solid #E0E8F0',borderRadius:8,padding:'9px 12px',fontSize:13,background:'#F7F6F2',color:'#0A2240',fontFamily:'Inter,sans-serif' }

  return (
    <div style={{ padding:20,display:'grid',gridTemplateColumns:'1fr 300px',gap:16,minHeight:'100%' }}>
      <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center' }}>
          <div style={{ fontSize:13,fontWeight:600,color:'#0A2240' }}>Week of {fmt(weekStart)} — {fmt(weekEnd)}</div>
          <Badge variant="warn">Due Friday 5pm</Badge>
        </div>

        {error && <div style={{ background:'#FDECEA',color:'#C0392B',padding:'11px 14px',borderRadius:8,fontSize:13,fontWeight:500 }}>⚠ {error}</div>}

        <Card>
          <div {...getRootProps()} className={`drop-zone${isDragActive?' dragging':''}`} style={{ marginBottom:14 }}>
            <input {...getInputProps()} />
            <div style={{ fontSize:36,marginBottom:10,opacity:0.6 }}>☁</div>
            <div style={{ fontSize:15,fontWeight:600,color:'#0A2240',marginBottom:6 }}>
              {isDragActive?'Drop it here':'Drop your report or invoice here'}
            </div>
            <div style={{ fontSize:11,color:'#7A8FA6',marginBottom:14 }}>PDF, Word, or Excel — optional but recommended</div>
            <Btn variant="amber" style={{ borderRadius:20 }}>{uploading?'Uploading...':'Browse files'}</Btn>
          </div>
        </Card>

        {uploadedFile && (
          <div style={{ background:'#E8F0F8',border:'0.5px solid #B5D4F4',borderRadius:8,padding:'10px 14px',display:'flex',alignItems:'center',gap:10 }}>
            <span style={{ fontSize:22 }}>⊟</span>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:12,fontWeight:600 }}>{uploadedFile.name}</div>
              <div style={{ fontSize:10,color:'#27AE60',fontWeight:600 }}>✓ Uploaded — AI will review this file</div>
            </div>
            <button onClick={()=>setUploadedFile(null)} style={{ background:'none',border:'none',fontSize:18,cursor:'pointer',color:'#7A8FA6' }}>×</button>
          </div>
        )}

        <Card>
          <CardHead>Weekly summary <span style={{ fontSize:11,fontWeight:400,color:'#7A8FA6' }}>required</span></CardHead>
          <div className="form-group">
            <Label required>What did you work on this week?</Label>
            <textarea value={summary} onChange={e=>setSummary(e.target.value)} placeholder="Describe your work — what you completed, who you collaborated with, key outcomes..." style={{ ...inp,height:100,resize:'none' }} />
          </div>
          <div className="form-group">
            <Label>Deliverables completed</Label>
            {deliverables.map((d,i)=>(
              <input key={i} value={d} onChange={e=>{const a=[...deliverables];a[i]=e.target.value;if(i===deliverables.length-1&&e.target.value)a.push('');setDeliverables(a)}} placeholder={i===0?'e.g. Delivered homepage redesign mockups':'+ Add another deliverable'} style={{ ...inp,marginBottom:6 }} />
            ))}
          </div>
          <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
            <div className="form-group">
              <Label required>Hours worked</Label>
              <input type="number" value={hours} onChange={e=>setHours(e.target.value)} placeholder="40" min={0} max={168} style={inp} />
            </div>
            <div className="form-group">
              <Label required>Invoice total ($)</Label>
              <input value={amount} onChange={e=>setAmount(e.target.value)} placeholder="4,800" style={inp} />
            </div>
          </div>
          <Btn variant="amber" full onClick={handleSubmit} disabled={submitting} style={{ padding:'12px 0',fontSize:14 }}>
            {submitting?'Submitting...':'Submit report & invoice →'}
          </Btn>
        </Card>
      </div>

      <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
        {contractorInfo && (
          <Card>
            <CardHead>My contract</CardHead>
            <InfoRow label="Agreed rate" value={<span style={{ fontWeight:700,color:'#0F3460' }}>${contractorInfo.agreed_rate}/hr</span>} />
            <InfoRow label="Rate ceiling" value={`$${contractorInfo.rate_ceiling}/hr`} />
            {contractorInfo.budget_total > 0 && (
              <>
                <InfoRow label="Total budget" value={formatCurrency(contractorInfo.budget_total)} />
                <InfoRow label="Budget used" value={formatCurrency(contractorInfo.budget_used||0)} />
                <InfoRow label="Remaining" value={<span style={{ color:'#27AE60',fontWeight:600 }}>{formatCurrency((contractorInfo.budget_total||0)-(contractorInfo.budget_used||0))}</span>} />
              </>
            )}
          </Card>
        )}
        <Card>
          <CardHead>Submission history</CardHead>
          {!history.length && <EmptyState icon="☰" title="No submissions yet" subtitle="Your first report will appear here." />}
          {history.slice(0,8).map((r:any)=>(
            <div key={r.id} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:'0.5px solid #F0F4F8' }}>
              <div>
                <div style={{ fontSize:11,fontWeight:500,color:'#0A2240' }}>{formatDate(r.week_start)}</div>
                <div style={{ fontSize:10,color:'#7A8FA6' }}>{r.hours_worked}h</div>
              </div>
              <div style={{ display:'flex',gap:8,alignItems:'center' }}>
                <span style={{ fontSize:12,fontWeight:700,color:'#0A2240' }}>{formatCurrency(r.invoices?.[0]?.amount||0)}</span>
                <Badge variant={r.status==='APPROVED'?'ok':r.status==='REVISION_REQUESTED'?'red':'warn'}>
                  {r.status.replace(/_/g,' ').toLowerCase()}
                </Badge>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
