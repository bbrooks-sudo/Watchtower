import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import ReportsClient from './ReportsClient'

export default function ReportsPage() {
  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE','OPERATIONS']}>
      <Topbar title="Weekly reports — AI assistant">
        <span style={{ fontSize: 12, color: '#E8A020', fontWeight: 600 }}>✦ AI active</span>
      </Topbar>
      <ReportsClient />
    </AppShell>
  )
}
