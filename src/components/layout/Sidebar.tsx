'use client'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { UserRole } from '@/types'

interface NavItem {
  href: string
  icon: string
  label: string
  badgeCount?: number
  badgeColor?: string
}

const NAV_OWNER: NavItem[] = [
  { href: '/dashboard', icon: '⊞', label: 'Dashboard' },
  { href: '/contractors', icon: '◎', label: 'Contractors' },
  { href: '/onboarding', icon: '⊕', label: 'Onboarding' },
  { href: '/reports', icon: '☰', label: 'Weekly reports' },
  { href: '/invoices', icon: '◈', label: 'Invoices' },
  { href: '/contracts', icon: '⊟', label: 'Contracts' },
  { href: '/broadcasts', icon: '◉', label: 'Broadcasts' },
  { href: '/settings', icon: '⚙', label: 'Settings' },
]

const NAV_CFO: NavItem[] = [
  { href: '/cfo', icon: '⬡', label: 'CFO dashboard' },
  { href: '/cfo/approvals', icon: '✓', label: 'Approvals' },
  { href: '/cfo/spend', icon: '◈', label: 'Spend analytics' },
  { href: '/invoices', icon: '◈', label: 'All invoices' },
  { href: '/contractors', icon: '◎', label: 'Contractors' },
  { href: '/broadcasts', icon: '◉', label: 'Broadcasts' },
]

const NAV_CONTRACTOR: NavItem[] = [
  { href: '/contractor/report', icon: '☰', label: 'My report' },
  { href: '/contractor/invoices', icon: '◈', label: 'My invoices' },
  { href: '/contractor/contract', icon: '⊟', label: 'My contract' },
  { href: '/contractor/notices', icon: '◉', label: 'Notices' },
]

interface SidebarProps {
  role: UserRole
  userName: string
  orgName?: string
  aiFlags?: number
  pendingNotices?: number
}

export default function Sidebar({ role, userName, orgName, aiFlags = 0, pendingNotices = 0 }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const isFinance = ['FINANCE', 'COMPANY_ADMIN', 'SUPER_ADMIN'].includes(role)
  const isCFOView = pathname.startsWith('/cfo')

  const nav = role === 'CONTRACTOR'
    ? NAV_CONTRACTOR
    : isFinance && isCFOView ? NAV_CFO
    : NAV_OWNER

  const isActive = (href: string) => {
    if (href === '/dashboard' || href === '/cfo') return pathname === href
    return pathname.startsWith(href)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const getBadge = (item: NavItem) => {
    if (item.label === 'Invoices' || item.label === 'Approvals') return aiFlags
    if (item.label === 'Notices') return pendingNotices
    return item.badgeCount
  }

  return (
    <div style={{ width: 210, background: '#0A2240', display: 'flex', flexDirection: 'column', height: '100vh', flexShrink: 0, position: 'sticky', top: 0 }}>
      <div style={{ padding: '16px 14px', borderBottom: '0.5px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 28, height: 28, background: '#E8A020', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>🗼</div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' }}>Watchtower</div>
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Contractor OS</div>
        </div>
      </div>

      {orgName && (
        <div style={{ padding: '7px 14px', fontSize: 10, color: 'rgba(255,255,255,0.4)', fontWeight: 500, borderBottom: '0.5px solid rgba(255,255,255,0.06)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {orgName}
        </div>
      )}

      <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        {nav.map(item => {
          const active = isActive(item.href)
          const badge = getBadge(item)
          return (
            <a key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: 9, padding: '8px 14px',
              fontSize: 12, textDecoration: 'none',
              borderLeft: active ? '2.5px solid #E8A020' : '2.5px solid transparent',
              background: active ? 'rgba(255,255,255,0.07)' : 'transparent',
              color: active ? '#fff' : 'rgba(255,255,255,0.5)',
              fontWeight: active ? 500 : 400, transition: 'all 0.12s',
            }}>
              <span style={{ fontSize: 14, width: 16, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {badge !== undefined && badge > 0 && (
                <span style={{ background: item.badgeColor || '#E8A020', color: '#fff', borderRadius: 8, padding: '1px 5px', fontSize: 9, fontWeight: 700 }}>{badge}</span>
              )}
            </a>
          )
        })}

        {isFinance && (
          <div style={{ margin: '10px 10px 4px', padding: '8px 10px', borderRadius: 7, background: 'rgba(255,255,255,0.04)', border: '0.5px solid rgba(255,255,255,0.08)' }}>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6 }}>View mode</div>
            <div style={{ display: 'flex', gap: 4 }}>
              <a href="/dashboard" style={{ flex: 1, background: !isCFOView ? '#E8A020' : 'rgba(255,255,255,0.08)', color: '#fff', border: 'none', borderRadius: 5, padding: '4px 0', fontSize: 9, fontWeight: 700, cursor: 'pointer', textAlign: 'center', textDecoration: 'none' }}>Ops</a>
              <a href="/cfo" style={{ flex: 1, background: isCFOView ? '#E8A020' : 'rgba(255,255,255,0.08)', color: '#fff', border: 'none', borderRadius: 5, padding: '4px 0', fontSize: 9, fontWeight: 700, cursor: 'pointer', textAlign: 'center', textDecoration: 'none' }}>CFO</a>
            </div>
          </div>
        )}
      </nav>

      <div style={{ padding: '12px 14px', borderTop: '0.5px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#1A4A7A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#E8A020', flexShrink: 0 }}>
            {userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName}</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', textTransform: 'capitalize' }}>{role.toLowerCase().replace(/_/g, ' ')}</div>
          </div>
        </div>
        <button onClick={handleSignOut} style={{ width: '100%', background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)', border: 'none', borderRadius: 6, padding: '7px 0', fontSize: 11, cursor: 'pointer', fontFamily: 'Inter, sans-serif', transition: 'background 0.15s' }}>
          Sign out
        </button>
      </div>
    </div>
  )
}
