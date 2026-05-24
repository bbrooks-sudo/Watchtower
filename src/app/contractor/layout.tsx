import AppShell from '@/components/layout/AppShell'

export default function ContractorLayout({ children }: { children: React.ReactNode }) {
  return <AppShell allowedRoles={['CONTRACTOR']}>{children}</AppShell>
}
