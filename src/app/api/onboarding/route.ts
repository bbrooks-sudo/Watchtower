import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@supabase/supabase-js'
import { sendInviteEmail } from '@/lib/email'
import { auditLog } from '@/lib/audit'
import { z } from 'zod'

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  roleTitle: z.string().min(2),
  department: z.string().optional(),
  agreedRate: z.coerce.number().positive(),
  rateCeiling: z.coerce.number().positive(),
  budgetTotal: z.coerce.number().optional(),
  cfoNotes: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const body = await req.json()
    const data = schema.parse(body)

    const adminSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Create Supabase auth user
    const tempPassword = Math.random().toString(36).slice(-12) + 'Wt1!'
    const { data: authUser, error: authErr } = await adminSupabase.auth.admin.createUser({
      email: data.email,
      password: tempPassword,
      email_confirm: true,
    })
    if (authErr) return NextResponse.json({ error: authErr.message }, { status: 400 })

    // Create user profile
    const { error: profileErr } = await adminSupabase.from('users').insert({
      id: authUser.user.id,
      email: data.email,
      full_name: data.fullName,
      role: 'CONTRACTOR',
      organization_id: user.organization_id,
    })
    if (profileErr) {
      await adminSupabase.auth.admin.deleteUser(authUser.user.id)
      return NextResponse.json({ error: profileErr.message }, { status: 400 })
    }

    // Create contractor record
    const { data: contractor, error: contractorErr } = await adminSupabase.from('contractors').insert({
      user_id: authUser.user.id,
      organization_id: user.organization_id,
      role_title: data.roleTitle,
      department: data.department,
      agreed_rate: data.agreedRate,
      rate_ceiling: data.rateCeiling,
      budget_total: data.budgetTotal || 0,
      cfo_notes: data.cfoNotes,
      status: 'ONBOARDING',
      onboarding_step: 'INVITED',
    }).select().single()
    if (contractorErr) return NextResponse.json({ error: contractorErr.message }, { status: 400 })

    // Generate invite link (password reset for them to set their own)
    const { data: resetLink } = await adminSupabase.auth.admin.generateLink({
      type: 'recovery',
      email: data.email,
    })

    const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://watchtowerhq.com'}/login`

    // Send invite email
    try {
      await sendInviteEmail({
        to: data.email,
        inviterName: user.full_name,
        orgName: 'your organization',
        inviteUrl,
      })
    } catch (emailErr) {
      console.error('Email send failed:', emailErr)
    }

    await auditLog({ organization_id: user.organization_id, user_id: user.id, action: 'INVITED', resource_type: 'contractor', resource_id: contractor.id })

    return NextResponse.json({ success: true, contractorId: contractor.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
