import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()
    const { data: contractor } = await supabase.from('contractors').select('id').eq('user_id', user.id).single()
    if (!contractor) return NextResponse.json({ invoices: [] })
    const { data } = await supabase.from('invoices').select('*').eq('contractor_id', contractor.id).order('created_at', { ascending: false })
    return NextResponse.json({ invoices: data || [] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}
