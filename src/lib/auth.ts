import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { UserRole, WatchtowerSession } from '@/types'

export async function getSession(): Promise<WatchtowerSession | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('users')
    .select('id, email, full_name, role, organization_id, avatar_url')
    .eq('id', user.id)
    .single()

  if (!profile) return null

  return {
    user: {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role as UserRole,
      organization_id: profile.organization_id,
      avatar_url: profile.avatar_url,
    }
  }
}

export async function requireSession(): Promise<WatchtowerSession> {
  const session = await getSession()
  if (!session) redirect('/login')
  return session
}

export async function requireRole(allowedRoles: UserRole[]): Promise<WatchtowerSession> {
  const session = await requireSession()
  if (!allowedRoles.includes(session.user.role)) {
    redirect('/dashboard')
  }
  return session
}

export function isAdmin(role: UserRole): boolean {
  return ['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(role)
}

export function isFinance(role: UserRole): boolean {
  return ['SUPER_ADMIN', 'COMPANY_ADMIN', 'FINANCE'].includes(role)
}

export function isOperations(role: UserRole): boolean {
  return ['SUPER_ADMIN', 'COMPANY_ADMIN', 'OPERATIONS'].includes(role)
}

export function canApproveInvoice(role: UserRole): boolean {
  return ['SUPER_ADMIN', 'COMPANY_ADMIN', 'FINANCE', 'OPERATIONS'].includes(role)
}

export function isContractor(role: UserRole): boolean {
  return role === 'CONTRACTOR'
}
