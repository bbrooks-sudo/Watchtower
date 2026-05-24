'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push('/dashboard')
    router.refresh()
  }

  const inp = { width: '100%', border: '0.5px solid #E0E8F0', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#0A2240', fontFamily: 'Inter, sans-serif', background: '#F7F6F2', marginTop: 6, display: 'block' as const }
  const lbl = { display: 'block' as const, fontSize: 10, fontWeight: 600 as const, color: '#7A8FA6', textTransform: 'uppercase' as const, letterSpacing: '0.07em' }

  return (
    <div style={{ minHeight: '100vh', background: '#0A2240', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ width: 52, height: 52, background: '#E8A020', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 16px' }}>🗼</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#fff', letterSpacing: '-0.02em' }}>Watchtower</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: 5 }}>Contractor OS</div>
        </div>
        <div style={{ background: '#fff', borderRadius: 18, padding: '36px 32px', boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#0A2240', marginBottom: 4 }}>Sign in</div>
          <div style={{ fontSize: 12, color: '#7A8FA6', marginBottom: 28 }}>Every contractor. Always in view.</div>
          {error && <div style={{ background: '#FDECEA', color: '#C0392B', padding: '10px 14px', borderRadius: 8, fontSize: 12, marginBottom: 18, fontWeight: 500 }}>{error}</div>}
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 16 }}>
              <label style={lbl}>Email address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@company.com" style={inp} />
            </div>
            <div style={{ marginBottom: 28 }}>
              <label style={lbl}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" style={inp} />
            </div>
            <button type="submit" disabled={loading} style={{ width: '100%', background: '#0F3460', color: '#fff', border: 'none', borderRadius: 10, padding: '13px 0', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, fontFamily: 'Inter, sans-serif', letterSpacing: '-0.01em' }}>
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: 22, fontSize: 12, color: '#7A8FA6' }}>
            New to Watchtower?{' '}
            <a href="/register" style={{ color: '#0F3460', fontWeight: 600 }}>Create account</a>
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>
          © 2026 Watchtower · Enterprise Contractor OS
        </div>
      </div>
    </div>
  )
}
export const dynamic = 'force-dynamic'
