import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()

    const { data: contractor } = await supabase
      .from('contractors').select('*').eq('user_id', user.id).single()

    const { data: reports } = await supabase
      .from('weekly_reports').select('*,invoices(amount,status)')
      .eq('contractor_id', contractor?.id)
      .order('week_start', { ascending: false }).limit(10)

    return NextResponse.json({ contractor, reports: reports || [] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}
