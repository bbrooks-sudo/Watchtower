'use client'
import React from 'react'
import { getInitials, statusColor, riskColor, riskBg } from '@/lib/utils'

// ── Design tokens ──────────────────────────────────────────────
export const C = {
  navy: '#0A2240',
  command: '#0F3460',
  steel: '#1A4A7A',
  amber: '#E8A020',
  gold: '#F5C842',
  mist: '#E8F0F8',
  warm: '#F7F6F2',
  slate: '#7A8FA6',
  red: '#C0392B',
  green: '#27AE60',
  border: '#E0E8F0',
}

// ── Badge ──────────────────────────────────────────────────────
interface BadgeProps {
  children: React.ReactNode
  variant?: 'ok' | 'warn' | 'red' | 'navy' | 'amber' | 'dark'
  status?: string
  risk?: string
}

export const Badge = ({ children, variant, status, risk }: BadgeProps) => {
  let bg = C.mist, color = C.command
  if (variant) {
    const map: Record<string, [string, string]> = {
      ok: ['#D4EDDA', '#155724'],
      warn: ['#FEF3CD', '#8A5A00'],
      red: ['#FDECEA', C.red],
      navy: [C.mist, C.command],
      amber: [C.amber, '#fff'],
      dark: [C.navy, C.gold],
    }
    ;[bg, color] = map[variant] || [C.mist, C.command]
  } else if (status) {
    const s = statusColor(status)
    bg = s.bg; color = s.color
  } else if (risk) {
    bg = riskBg(risk); color = riskColor(risk)
  }
  return (
    <span style={{
      background: bg, color, fontSize: 10, fontWeight: 600,
      padding: '2px 9px', borderRadius: 20, whiteSpace: 'nowrap',
      display: 'inline-flex', alignItems: 'center', gap: 3,
    }}>{children}</span>
  )
}

// ── Button ─────────────────────────────────────────────────────
interface BtnProps {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'amber' | 'ghost' | 'mist' | 'green' | 'danger'
  full?: boolean
  small?: boolean
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  style?: React.CSSProperties
  href?: string
}

export const Btn = ({ children, onClick, variant = 'primary', full, small, type, disabled, loading, style: sx }: BtnProps) => {
  const variants: Record<string, React.CSSProperties> = {
    primary: { background: C.command, color: '#fff', border: 'none' },
    amber: { background: C.amber, color: '#fff', border: 'none' },
    ghost: { background: 'transparent', color: C.command, border: `1.5px solid ${C.command}` },
    mist: { background: C.mist, color: C.command, border: 'none' },
    green: { background: C.green, color: '#fff', border: 'none' },
    danger: { background: C.red, color: '#fff', border: 'none' },
  }
  return (
    <button
      onClick={onClick} type={type || 'button'}
      disabled={disabled || loading}
      style={{
        ...variants[variant],
        padding: small ? '5px 11px' : '9px 16px',
        fontSize: small ? 11 : 13,
        fontWeight: 500, cursor: disabled || loading ? 'not-allowed' : 'pointer',
        borderRadius: 8, width: full ? '100%' : undefined,
        display: 'inline-flex', alignItems: 'center', gap: 6,
        whiteSpace: 'nowrap', fontFamily: 'Inter, sans-serif',
        opacity: disabled ? 0.5 : 1, transition: 'opacity 0.15s',
        justifyContent: full ? 'center' : undefined,
        ...sx,
      }}
    >
      {loading ? 'Loading...' : children}
    </button>
  )
}

// ── Card ───────────────────────────────────────────────────────
export const Card = ({ children, style: sx }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <div style={{ background: '#fff', borderRadius: 10, border: `0.5px solid ${C.border}`, padding: '16px 18px', ...sx }}>
    {children}
  </div>
)

export const CardHead = ({ children }: { children: React.ReactNode }) => (
  <div style={{ fontSize: 13, fontWeight: 600, color: C.navy, marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    {children}
  </div>
)

// ── Metric Card ────────────────────────────────────────────────
export const MetricCard = ({ label, value, sub, danger, success }: { label: string; value: string | number; sub?: string; danger?: boolean; success?: boolean }) => (
  <div style={{ background: C.warm, borderRadius: 10, padding: '14px 16px', border: `0.5px solid ${C.border}` }}>
    <div style={{ fontSize: 10, color: C.slate, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>{label}</div>
    <div style={{ fontSize: 26, fontWeight: 600, color: danger ? C.red : success ? C.green : C.navy, lineHeight: 1.1 }}>{value}</div>
    {sub && <div style={{ fontSize: 10, color: C.slate, marginTop: 4 }}>{sub}</div>}
  </div>
)

// ── Avatar ─────────────────────────────────────────────────────
export const Avatar = ({ name, size = 30 }: { name: string; size?: number }) => (
  <div style={{
    width: size, height: size, borderRadius: '50%', background: C.mist,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: size * 0.35, fontWeight: 600, color: C.command, flexShrink: 0,
  }}>{getInitials(name || 'U')}</div>
)

// ── Label ──────────────────────────────────────────────────────
export const Label = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
  <label style={{ fontSize: 10, fontWeight: 600, color: C.slate, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5, display: 'block' }}>
    {children}{required && <span style={{ color: C.red, marginLeft: 2 }}>*</span>}
  </label>
)

// ── Input ──────────────────────────────────────────────────────
export const Input = ({ value, onChange, placeholder, type, name, required, min, max, step, style: sx, disabled }: {
  value?: string | number; onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string; type?: string; name?: string; required?: boolean;
  min?: number; max?: number; step?: string; style?: React.CSSProperties; disabled?: boolean;
}) => (
  <input
    value={value} onChange={onChange} placeholder={placeholder}
    type={type || 'text'} name={name} required={required}
    min={min} max={max} step={step} disabled={disabled}
    style={{
      width: '100%', border: `0.5px solid ${C.border}`, borderRadius: 7,
      padding: '9px 11px', fontSize: 13, background: C.warm, color: C.navy,
      fontFamily: 'Inter, sans-serif', ...sx,
    }}
  />
)

// ── Textarea ───────────────────────────────────────────────────
export const Textarea = ({ value, onChange, placeholder, rows, name, required, style: sx }: {
  value?: string; onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string; rows?: number; name?: string; required?: boolean; style?: React.CSSProperties;
}) => (
  <textarea
    value={value} onChange={onChange} placeholder={placeholder}
    rows={rows || 4} name={name} required={required}
    style={{
      width: '100%', border: `0.5px solid ${C.border}`, borderRadius: 7,
      padding: '9px 11px', fontSize: 13, background: C.warm, color: C.navy,
      fontFamily: 'Inter, sans-serif', resize: 'vertical', ...sx,
    }}
  />
)

// ── Select ─────────────────────────────────────────────────────
export const Select = ({ value, onChange, children, name, required }: {
  value?: string; onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode; name?: string; required?: boolean;
}) => (
  <select
    value={value} onChange={onChange} name={name} required={required}
    style={{
      width: '100%', border: `0.5px solid ${C.border}`, borderRadius: 7,
      padding: '9px 11px', fontSize: 13, background: C.warm, color: C.navy,
      fontFamily: 'Inter, sans-serif', cursor: 'pointer',
    }}
  >{children}</select>
)

// ── Progress Bar ───────────────────────────────────────────────
export const ProgressBar = ({ pct, color }: { pct: number; color?: string }) => (
  <div style={{ height: 4, background: C.mist, borderRadius: 2, overflow: 'hidden' }}>
    <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: color || C.command, borderRadius: 2, transition: 'width 0.3s' }} />
  </div>
)

// ── AI Flag Block ──────────────────────────────────────────────
export const AiFlag = ({ title, detail, severity, onApprove, onReject }: {
  title: string; detail: string; severity?: string;
  onApprove?: () => void; onReject?: () => void;
}) => (
  <div style={{ background: '#FEF3CD', border: `0.5px solid ${C.gold}`, borderRadius: 8, padding: '11px 13px', marginBottom: 8 }}>
    <div style={{ fontSize: 11, fontWeight: 600, color: '#8A5A00', marginBottom: 3 }}>
      ✦ {title}
      {severity && <span style={{ marginLeft: 8, background: riskBg(severity), color: riskColor(severity), fontSize: 9, padding: '1px 6px', borderRadius: 10, fontWeight: 600 }}>{severity}</span>}
    </div>
    <div style={{ fontSize: 11, color: '#8A5A00', lineHeight: 1.5, marginBottom: onApprove ? 8 : 0 }}>{detail}</div>
    {(onApprove || onReject) && (
      <div style={{ display: 'flex', gap: 6 }}>
        {onApprove && <Btn small variant="mist" onClick={onApprove}>Approve anyway</Btn>}
        {onReject && <Btn small variant="danger" onClick={onReject}>Request revision</Btn>}
      </div>
    )}
  </div>
)

// ── Divider ────────────────────────────────────────────────────
export const Divider = ({ style: sx }: { style?: React.CSSProperties }) => (
  <div style={{ height: '0.5px', background: C.border, ...sx }} />
)

// ── Spinner ────────────────────────────────────────────────────
export const Spinner = ({ size = 18 }: { size?: number }) => (
  <div style={{
    width: size, height: size, border: `2px solid ${C.border}`,
    borderTop: `2px solid ${C.command}`, borderRadius: '50%',
    animation: 'spin 0.7s linear infinite', display: 'inline-block',
  }}>
    <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
  </div>
)

// ── Empty State ────────────────────────────────────────────────
export const EmptyState = ({ icon, title, subtitle, action }: {
  icon?: string; title: string; subtitle?: string; action?: React.ReactNode
}) => (
  <div style={{ padding: '48px 20px', textAlign: 'center' }}>
    {icon && <div style={{ fontSize: 36, marginBottom: 14, opacity: 0.3 }}>{icon}</div>}
    <div style={{ fontSize: 15, fontWeight: 600, color: C.navy, marginBottom: 6 }}>{title}</div>
    {subtitle && <div style={{ fontSize: 13, color: C.slate, lineHeight: 1.6, marginBottom: 20, maxWidth: 320, margin: '0 auto 20px' }}>{subtitle}</div>}
    {action}
  </div>
)

// ── Section Header ─────────────────────────────────────────────
export const SectionHeader = ({ n, children, badge }: { n?: string; children: React.ReactNode; badge?: string }) => (
  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.slate, marginBottom: 10, display: 'flex', gap: 7, alignItems: 'center' }}>
    {n && <span style={{ background: C.command, color: '#fff', borderRadius: 4, padding: '2px 7px', fontSize: 9 }}>{n}</span>}
    {children}
    {badge && <span style={{ background: C.amber, color: '#fff', borderRadius: 4, padding: '2px 7px', fontSize: 9 }}>{badge}</span>}
  </div>
)

// ── Table Row ──────────────────────────────────────────────────
export const TableRow = ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
  <div onClick={onClick} style={{
    display: 'contents',
    cursor: onClick ? 'pointer' : undefined,
  }}>{children}</div>
)

// ── Info Row ───────────────────────────────────────────────────
export const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: `0.5px solid ${C.mist}` }}>
    <span style={{ fontSize: 12, color: C.slate }}>{label}</span>
    <span style={{ fontSize: 12, fontWeight: 500, color: C.navy }}>{value}</span>
  </div>
)

// ── Toast (simple) ─────────────────────────────────────────────
export const Toast = ({ message, type }: { message: string; type: 'success' | 'error' | 'info' }) => {
  const colors = { success: C.green, error: C.red, info: C.command }
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, background: colors[type] || C.command,
      color: '#fff', padding: '12px 20px', borderRadius: 10, fontSize: 13, fontWeight: 500,
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)', zIndex: 9999,
    }}>{message}</div>
  )
}
