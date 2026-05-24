'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', orgName: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: form.fullName, email: form.email, password: form.password, orgName: form.orgName, role: 'COMPANY_ADMIN' }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Registration failed'); setLoading(false); return }
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
    if (signInErr) { setError(signInErr.message); setLoading(false); return }
    router.push('/dashboard')
    router.refresh()
  }

  const inp = { width: '100%', border: '0.5px solid #E0E8F0', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#0A2240', fontFamily: 'Inter, sans-serif', background: '#F7F6F2', marginTop: 6, display: 'block' as const }
  const lbl = { display: 'block' as const, fontSize: 10, fontWeight: 600 as const, color: '#7A8FA6', textTransform: 'uppercase' as const, letterSpacing: '0.07em' }

  return (
    <div style={{ minHeight: '100vh', background: '#0A2240', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 52, height: 52, background: '#E8A020', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 16px' }}>🗼</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: '#fff' }}>Create your account</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>Set up Watchtower for your organization</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 18, padding: '36px 32px', boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }}>
          {error && <div style={{ background: '#FDECEA', color: '#C0392B', padding: '10px 14px', borderRadius: 8, fontSize: 12, marginBottom: 20, fontWeight: 500 }}>{error}</div>}
          <form onSubmit={handleRegister}>
            {[
              { key: 'orgName', label: 'Organization name', type: 'text', ph: 'Acme Corp' },
              { key: 'fullName', label: 'Your full name', type: 'text', ph: 'Jane Smith' },
              { key: 'email', label: 'Work email', type: 'email', ph: 'jane@acme.com' },
              { key: 'password', label: 'Password', type: 'password', ph: 'Minimum 8 characters' },
            ].map(f => (
              <div key={f.key} style={{ marginBottom: 18 }}>
                <label style={lbl}>{f.label}</label>
                <input type={f.type} value={form[f.key as keyof typeof form]} onChange={e => set(f.key, e.target.value)} required placeholder={f.ph} style={inp} minLength={f.key === 'password' ? 8 : undefined} />
              </div>
            ))}
            <button type="submit" disabled={loading} style={{ width: '100%', background: '#E8A020', color: '#fff', border: 'none', borderRadius: 10, padding: '13px 0', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, fontFamily: 'Inter, sans-serif', marginTop: 10 }}>
              {loading ? 'Creating account...' : 'Create account →'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: 22, fontSize: 12, color: '#7A8FA6' }}>
            Already have an account? <a href="/login" style={{ color: '#0F3460', fontWeight: 600 }}>Sign in</a>
          </div>
        </div>
      </div>
    </div>
  )
}
export const dynamic = 'force-dynamic'
