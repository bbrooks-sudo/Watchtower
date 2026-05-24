import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()
    const status = req.nextUrl.searchParams.get('status')

    let query = supabase
      .from('invoices')
      .select('*,contractors(id,agreed_rate,rate_ceiling,users(full_name))')
      .eq('organization_id', user.organization_id)
      .order('created_at', { ascending: false })
      .limit(100)

    if (status) query = query.eq('status', status)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ invoices: data })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}
