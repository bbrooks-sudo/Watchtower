import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({ broadcastId: z.string() })

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()
    const body = await req.json()
    const { broadcastId } = schema.parse(body)

    const { error } = await supabase.from('broadcast_acks').upsert({
      broadcast_id: broadcastId,
      user_id: user.id,
    }, { onConflict: 'broadcast_id,user_id' })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
