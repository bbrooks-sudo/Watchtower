import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import BroadcastsClient from './BroadcastsClient'

export default function BroadcastsPage() {
  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE','OPERATIONS']}>
      <Topbar title="Broadcasts" />
      <BroadcastsClient />
    </AppShell>
  )
}
