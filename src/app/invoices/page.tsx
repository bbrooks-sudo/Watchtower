import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import InvoicesClient from './InvoicesClient'

export default function InvoicesPage() {
  return (
    <AppShell allowedRoles={['SUPER_ADMIN','COMPANY_ADMIN','FINANCE','OPERATIONS']}>
      <Topbar title="Invoices" />
      <InvoicesClient />
    </AppShell>
  )
}
