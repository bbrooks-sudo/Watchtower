import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  orgName: z.string().min(2).optional(),
  role: z.enum(['COMPANY_ADMIN', 'FINANCE', 'OPERATIONS', 'CONTRACTOR']).default('COMPANY_ADMIN'),
  organizationId: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const adminSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    const body = await req.json()
    const data = schema.parse(body)

    let orgId = data.organizationId
    if (!orgId && data.orgName) {
      const slug = data.orgName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-') + '-' + Date.now()
      const { data: org, error: orgErr } = await adminSupabase
        .from('organizations').insert({ name: data.orgName, slug }).select().single()
      if (orgErr) return NextResponse.json({ error: orgErr.message }, { status: 400 })
      orgId = org.id
    }

    const { data: authUser, error: authErr } = await adminSupabase.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
    })
    if (authErr) return NextResponse.json({ error: authErr.message }, { status: 400 })

    const { error: profileErr } = await adminSupabase.from('users').insert({
      id: authUser.user.id, email: data.email, full_name: data.fullName,
      role: data.role, organization_id: orgId,
    })
    if (profileErr) {
      await adminSupabase.auth.admin.deleteUser(authUser.user.id)
      return NextResponse.json({ error: profileErr.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, userId: authUser.user.id, orgId })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Registration failed' }, { status: 400 })
  }
}
