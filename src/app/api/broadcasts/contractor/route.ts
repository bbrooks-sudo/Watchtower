import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('broadcasts')
      .select('*,users(full_name),broadcast_acks(id,user_id)')
      .eq('organization_id', user.organization_id)
      .order('sent_at', { ascending: false })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    const enriched = (data || []).map(b => ({
      ...b,
      sent_by_name: b.users?.full_name,
      acked: (b.broadcast_acks || []).some((a: any) => a.user_id === user.id),
    }))
    return NextResponse.json({ broadcasts: enriched })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}
