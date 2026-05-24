import { createClient } from '@/lib/supabase/server'
import type { AuditAction } from '@/types'

export async function auditLog({
  organization_id,
  user_id,
  action,
  resource_type,
  resource_id,
  metadata,
  ip_address,
}: {
  organization_id: string
  user_id?: string
  action: AuditAction
  resource_type: string
  resource_id: string
  metadata?: Record<string, unknown>
  ip_address?: string
}) {
  try {
    const supabase = await createClient()
    await supabase.from('audit_logs').insert({
      organization_id,
      user_id,
      action,
      resource_type,
      resource_id,
      metadata,
      ip_address,
    })
  } catch (err) {
    // Audit logs should never crash the app
    console.error('[AuditLog] Failed to write:', err)
  }
}
