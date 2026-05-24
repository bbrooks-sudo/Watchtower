import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { sendInviteEmail } from '@/lib/email'
import { auditLog } from '@/lib/audit'
import { z } from 'zod'

const createSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2),
  roleTitle: z.string().min(2),
  department: z.string().optional(),
  agreedRate: z.coerce.number().positive(),
  rateCeiling: z.coerce.number().positive(),
  budgetTotal: z.coerce.number().min(0).optional().default(0),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  notes: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()
    const status = req.nextUrl.searchParams.get('status')

    let query = supabase
      .from('contractors')
      .select('id,role_title,department,agreed_rate,rate_ceiling,budget_total,budget_used,status,onboarding_step,created_at,users(full_name,email)')
      .eq('organization_id', user.organization_id)
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ contractors: data })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const body = await req.json()
    const data = createSchema.parse(body)

    const adminSupa = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // 1. Create Supabase auth user
    const tempPw = Math.random().toString(36).slice(-10) + 'Wt1!'
    const { data: authUser, error: authErr } = await adminSupa.auth.admin.createUser({
      email: data.email,
      password: tempPw,
      email_confirm: true,
    })
    if (authErr) {
      if (authErr.message.includes('already registered')) {
        return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 400 })
      }
      return NextResponse.json({ error: authErr.message }, { status: 400 })
    }

    // 2. Create user profile
    const { error: profileErr } = await adminSupa.from('users').insert({
      id: authUser.user.id,
      email: data.email,
      full_name: data.fullName,
      role: 'CONTRACTOR',
      organization_id: user.organization_id,
    })
    if (profileErr) {
      await adminSupa.auth.admin.deleteUser(authUser.user.id)
      return NextResponse.json({ error: profileErr.message }, { status: 400 })
    }

    // 3. Create contractor record
    const { data: contractor, error: contractorErr } = await adminSupa.from('contractors').insert({
      user_id: authUser.user.id,
      organization_id: user.organization_id,
      role_title: data.roleTitle,
      department: data.department || null,
      agreed_rate: data.agreedRate,
      rate_ceiling: data.rateCeiling,
      budget_total: data.budgetTotal ?? 0,
      start_date: data.startDate || null,
      end_date: data.endDate || null,
      notes: data.notes || null,
      status: 'ONBOARDING',
      onboarding_step: 'INVITED',
    }).select().single()
    if (contractorErr) {
      await adminSupa.auth.admin.deleteUser(authUser.user.id)
      return NextResponse.json({ error: contractorErr.message }, { status: 400 })
    }

    // 4. Generate magic link for contractor to set password
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const { data: linkData } = await adminSupa.auth.admin.generateLink({
      type: 'magiclink',
      email: data.email,
      options: { redirectTo: `${appUrl}/contractor/report` },
    })

    const inviteUrl = linkData?.properties?.hashed_token
      ? `${appUrl}/login`
      : `${appUrl}/login`

    // 5. Send invite email
    try {
      await sendInviteEmail({
        to: data.email,
        inviterName: user.full_name,
        orgName: user.organization_id, // will be replaced with real name in email lib
        inviteUrl,
      })
    } catch (emailErr) {
      console.error('[Invite] Email failed (non-fatal):', emailErr)
    }

    // 6. Audit
    await auditLog({
      organization_id: user.organization_id,
      user_id: user.id,
      action: 'INVITED',
      resource_type: 'contractor',
      resource_id: contractor.id,
      metadata: { email: data.email, role: data.roleTitle },
    })

    return NextResponse.json({ success: true, contractorId: contractor.id })
  } catch (e: any) {
    console.error('[POST /api/contractors]', e)
    if (e.name === 'ZodError') {
      return NextResponse.json({ error: 'Invalid input: ' + e.errors[0]?.message }, { status: 400 })
    }
    return NextResponse.json({ error: e.message || 'Failed to create contractor' }, { status: 500 })
  }
}
