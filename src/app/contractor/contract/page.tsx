import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import ContractorContractClient from './ContractorContractClient'

export default function ContractorContractPage() {
  return (
    <AppShell allowedRoles={['CONTRACTOR']}>
      <Topbar title="My contract" />
      <ContractorContractClient />
    </AppShell>
  )
}
