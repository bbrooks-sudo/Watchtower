import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import ContractorInvoicesClient from './ContractorInvoicesClient'

export default function ContractorInvoicesPage() {
  return (
    <AppShell allowedRoles={['CONTRACTOR']}>
      <Topbar title="My invoices" />
      <ContractorInvoicesClient />
    </AppShell>
  )
}
