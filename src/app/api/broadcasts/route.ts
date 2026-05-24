import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { auditLog } from '@/lib/audit'
import { z } from 'zod'

const schema = z.object({
  subject: z.string().min(2),
  body: z.string().min(5),
  requiresAck: z.boolean().default(true),
})

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()

    const { data: contractors_count } = await supabase
      .from('contractors').select('id', { count: 'exact', head: false }).eq('organization_id', user.organization_id).eq('status', 'ACTIVE')

    const { data, error } = await supabase
      .from('broadcasts')
      .select('*,users(full_name),broadcast_acks(id,user_id,acked_at,users(full_name))')
      .eq('organization_id', user.organization_id)
      .order('sent_at', { ascending: false })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    const enriched = (data || []).map(b => ({ ...b, total_contractors: contractors_count?.length || 0, sent_by_name: b.users?.full_name }))
    return NextResponse.json({ broadcasts: enriched })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()
    const body = await req.json()
    const data = schema.parse(body)

    const { data: broadcast, error } = await supabase.from('broadcasts').insert({
      organization_id: user.organization_id,
      sent_by: user.id,
      subject: data.subject,
      body: data.body,
      requires_ack: data.requiresAck,
    }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    await auditLog({ organization_id: user.organization_id, user_id: user.id, action: 'CREATED', resource_type: 'broadcast', resource_id: broadcast.id })

    return NextResponse.json({ success: true, broadcastId: broadcast.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
