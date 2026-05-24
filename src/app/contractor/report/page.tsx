import AppShell from '@/components/layout/AppShell'
import Topbar from '@/components/layout/Topbar'
import ContractorReportClient from './ContractorReportClient'

export default function ContractorReportPage() {
  return (
    <AppShell allowedRoles={['CONTRACTOR']}>
      <Topbar title="Submit weekly report" />
      <ContractorReportClient />
    </AppShell>
  )
}
