'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHead, Label, Btn } from '@/components/ui'

export default function NewContractorForm() {
  const router = useRouter()
  const [form, setForm] = useState({
    email: '', fullName: '', roleTitle: '', department: '',
    agreedRate: '', rateCeiling: '', budgetTotal: '',
    startDate: '', endDate: '', notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [invitedEmail, setInvitedEmail] = useState('')

  const update = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.agreedRate && form.rateCeiling && parseFloat(form.agreedRate) > parseFloat(form.rateCeiling)) {
      setError('Agreed rate cannot exceed the rate ceiling.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/contractors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          fullName: form.fullName,
          roleTitle: form.roleTitle,
          department: form.department || undefined,
          agreedRate: parseFloat(form.agreedRate),
          rateCeiling: parseFloat(form.rateCeiling),
          budgetTotal: parseFloat(form.budgetTotal) || 0,
          startDate: form.startDate || undefined,
          endDate: form.endDate || undefined,
          notes: form.notes || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to create contractor. Please try again.')
        setSubmitting(false)
        return
      }
      setInvitedEmail(form.email)
      setSuccess(true)
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div style={{ padding: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
        <div style={{ textAlign: 'center', maxWidth: 420 }}>
          <div style={{ width: 72, height: 72, background: '#D4EDDA', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 20px' }}>✓</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0A2240', marginBottom: 10 }}>Invitation sent!</div>
          <div style={{ fontSize: 14, color: '#7A8FA6', lineHeight: 1.7, marginBottom: 8 }}>An invitation has been sent to</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#0F3460', marginBottom: 16 }}>{invitedEmail}</div>
          <div style={{ fontSize: 13, color: '#7A8FA6', lineHeight: 1.7, marginBottom: 32 }}>
            They&apos;ll receive an email to set up their account and complete onboarding. Track their progress in the pipeline.
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <Btn variant="primary" onClick={() => router.push('/onboarding')}>View pipeline →</Btn>
            <Btn variant="amber" onClick={() => { setSuccess(false); setForm({ email:'',fullName:'',roleTitle:'',department:'',agreedRate:'',rateCeiling:'',budgetTotal:'',startDate:'',endDate:'',notes:'' }) }}>Invite another</Btn>
          </div>
        </div>
      </div>
    )
  }

  const inp: React.CSSProperties = { width: '100%', border: '0.5px solid #E0E8F0', borderRadius: 8, padding: '9px 12px', fontSize: 13, background: '#F7F6F2', color: '#0A2240', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' }

  return (
    <div style={{ padding: 24, maxWidth: 660, margin: '0 auto' }}>
      <Card>
        <CardHead>Contractor details</CardHead>
        {error && (
          <div style={{ background: '#FDECEA', color: '#C0392B', padding: '11px 14px', borderRadius: 8, fontSize: 13, marginBottom: 20, fontWeight: 500 }}>
            ⚠ {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <Label required>Full name</Label>
              <input style={inp} type="text" value={form.fullName} onChange={update('fullName')} placeholder="Jane Smith" required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <Label required>Email address</Label>
              <input style={inp} type="email" value={form.email} onChange={update('email')} placeholder="jane@contractor.com" required />
            </div>
            <div className="form-group">
              <Label required>Role / title</Label>
              <input style={inp} type="text" value={form.roleTitle} onChange={update('roleTitle')} placeholder="Senior Designer" required />
            </div>
            <div className="form-group">
              <Label>Department</Label>
              <input style={inp} type="text" value={form.department} onChange={update('department')} placeholder="Marketing" />
            </div>
            <div className="form-group">
              <Label required>Agreed rate ($/hr)</Label>
              <input style={inp} type="number" value={form.agreedRate} onChange={update('agreedRate')} placeholder="120" min="1" step="0.5" required />
            </div>
            <div className="form-group">
              <Label required>Rate ceiling ($/hr)</Label>
              <input style={inp} type="number" value={form.rateCeiling} onChange={update('rateCeiling')} placeholder="150" min="1" step="0.5" required />
              <div style={{ fontSize: 10, color: '#7A8FA6', marginTop: 4 }}>AI flags invoices exceeding this rate</div>
            </div>
            <div className="form-group">
              <Label>Total budget ($)</Label>
              <input style={inp} type="number" value={form.budgetTotal} onChange={update('budgetTotal')} placeholder="50000" min="0" />
            </div>
            <div className="form-group" />
            <div className="form-group">
              <Label>Start date</Label>
              <input style={inp} type="date" value={form.startDate} onChange={update('startDate')} />
            </div>
            <div className="form-group">
              <Label>End date</Label>
              <input style={inp} type="date" value={form.endDate} onChange={update('endDate')} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <Label>Notes</Label>
              <textarea value={form.notes} onChange={update('notes') as any} placeholder="Any notes about the engagement, expectations, or deliverables..." rows={3} style={{ ...inp, height: 80, resize: 'vertical' as const }} />
            </div>
          </div>

          <div style={{ background: '#EBF5FF', border: '0.5px solid #B5D4F4', borderRadius: 8, padding: '12px 14px', marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: '#0F3460', fontWeight: 600, marginBottom: 4 }}>✉ What happens after you send</div>
            <div style={{ fontSize: 12, color: '#0F3460', lineHeight: 1.7 }}>
              Contractor receives email invite → creates account → uploads W9 &amp; insurance → signs agreement → CFO approves → goes active. Track every step in the onboarding pipeline.
            </div>
          </div>

          <Btn type="submit" variant="amber" full disabled={submitting} loading={submitting}>
            {submitting ? 'Sending invite...' : 'Send invitation →'}
          </Btn>
        </form>
      </Card>
    </div>
  )
}
