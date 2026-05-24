import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import NewContractorForm from './NewContractorForm'

export default function NewContractorPage() {
  return (
    <AppShell allowedRoles={['COMPANY_ADMIN', 'OPERATIONS', 'SUPER_ADMIN', 'FINANCE']}>
      <Topbar title="Invite new contractor" />
      <NewContractorForm />
    </AppShell>
  )
}
