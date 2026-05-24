import React from 'react'

interface TopbarProps {
  title: string
  subtitle?: string
  children?: React.ReactNode
}

export default function Topbar({ title, subtitle, children }: TopbarProps) {
  return (
    <div style={{
      background: '#fff', borderBottom: '0.5px solid #E0E8F0',
      padding: '0 20px', height: 52, display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', flexShrink: 0, position: 'sticky', top: 0, zIndex: 10,
    }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#0A2240' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 11, color: '#7A8FA6', marginTop: 1 }}>{subtitle}</div>}
      </div>
      {children && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{children}</div>
      )}
    </div>
  )
}
