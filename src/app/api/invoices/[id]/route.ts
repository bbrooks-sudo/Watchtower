import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { auditLog } from '@/lib/audit'
import { z } from 'zod'

const schema = z.object({ action: z.enum(['approve','reject','flag']) })

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { user } = await requireSession()
    const supabase = await createClient()
    const body = await req.json()
    const { action } = schema.parse(body)

    const statusMap: Record<string, string> = {
      approve: 'APPROVED',
      reject: 'REVISION_REQUESTED',
      flag: 'FLAGGED',
    }

    const update: Record<string, unknown> = { status: statusMap[action] }
    if (action === 'approve') {
      update.approved_by = user.id
      update.approved_at = new Date().toISOString()
    }

    const { error } = await supabase
      .from('invoices')
      .update(update)
      .eq('id', id)
      .eq('organization_id', user.organization_id)

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    await auditLog({
      organization_id: user.organization_id,
      user_id: user.id,
      action: action === 'approve' ? 'APPROVED' : 'REJECTED',
      resource_type: 'invoice',
      resource_id: id,
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
