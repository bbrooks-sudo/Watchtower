import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { analyzeInvoice, analyzeReport } from '@/lib/ai'
import { auditLog } from '@/lib/audit'
import { z } from 'zod'

const schema = z.object({
  weekStart: z.string(),
  weekEnd: z.string(),
  summary: z.string().min(10),
  deliverables: z.array(z.string()),
  hoursWorked: z.number().positive(),
  invoiceAmount: z.number().positive(),
  fileUrl: z.string().optional(),
  fileName: z.string().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()

    if (user.role === 'CONTRACTOR') {
      const { data: contractor } = await supabase.from('contractors').select('id').eq('user_id', user.id).single()
      if (!contractor) return NextResponse.json({ reports: [] })
      const { data } = await supabase.from('weekly_reports').select('*,invoices(amount,status)').eq('contractor_id', contractor.id).order('week_start', { ascending: false })
      return NextResponse.json({ reports: data || [] })
    }

    const { data } = await supabase
      .from('weekly_reports')
      .select('*,contractors(id,role_title,rate_ceiling,users(full_name)),invoices(amount,status,ai_analysis)')
      .eq('organization_id', user.organization_id)
      .order('week_start', { ascending: false })
      .limit(50)
    return NextResponse.json({ reports: data || [] })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    if (user.role !== 'CONTRACTOR') return NextResponse.json({ error: 'Only contractors can submit reports' }, { status: 403 })

    const supabase = await createClient()
    const body = await req.json()
    const data = schema.parse(body)

    const { data: contractor } = await supabase
      .from('contractors')
      .select('*')
      .eq('user_id', user.id)
      .single()
    if (!contractor) return NextResponse.json({ error: 'Contractor record not found' }, { status: 404 })

    const { data: prevInvoices } = await supabase
      .from('invoices')
      .select('amount,hours_worked,invoice_number,created_at')
      .eq('contractor_id', contractor.id)
      .order('created_at', { ascending: false })
      .limit(6)

    const { data: prevReports } = await supabase
      .from('weekly_reports')
      .select('summary')
      .eq('contractor_id', contractor.id)
      .order('week_start', { ascending: false })
      .limit(4)

    // Create report
    const { data: report, error: reportErr } = await supabase.from('weekly_reports').insert({
      contractor_id: contractor.id,
      organization_id: user.organization_id,
      week_start: data.weekStart,
      week_end: data.weekEnd,
      summary: data.summary,
      deliverables: data.deliverables,
      hours_worked: data.hoursWorked,
      file_url: data.fileUrl,
      file_name: data.fileName,
      status: 'SUBMITTED',
    }).select().single()
    if (reportErr) return NextResponse.json({ error: reportErr.message }, { status: 400 })

    // Run AI analysis in background (don't await to keep response fast)
    const runAI = async () => {
      try {
        const [invoiceAI, reportAI] = await Promise.all([
          analyzeInvoice({
            contractor_name: user.full_name,
            agreed_rate: contractor.agreed_rate,
            rate_ceiling: contractor.rate_ceiling,
            hours_worked: data.hoursWorked,
            invoice_amount: data.invoiceAmount,
            deliverables: data.deliverables,
            previous_invoices: (prevInvoices || []).map(i => ({ amount: i.amount, hours: i.hours_worked, invoice_number: i.invoice_number, date: i.created_at })),
            report_summary: data.summary,
            budget_remaining: (contractor.budget_total || 0) - (contractor.budget_used || 0),
          }),
          analyzeReport({
            summary: data.summary,
            deliverables: data.deliverables,
            hours: data.hoursWorked,
            previous_summaries: (prevReports || []).map((r: any) => r.summary),
          }),
        ])

        const implied_rate = data.invoiceAmount / data.hoursWorked
        const invoiceStatus = invoiceAI.risk_level === 'HIGH' || invoiceAI.risk_level === 'CRITICAL' ? 'FLAGGED' : 'UNDER_REVIEW'

        await supabase.from('invoices').insert({
          contractor_id: contractor.id,
          organization_id: user.organization_id,
          report_id: report.id,
          amount: data.invoiceAmount,
          hours_worked: data.hoursWorked,
          implied_rate,
          file_url: data.fileUrl,
          file_name: data.fileName,
          status: invoiceStatus,
          ai_flags: invoiceAI.flags,
          ai_analysis: invoiceAI.summary,
          risk_level: invoiceAI.risk_level,
        })

        await supabase.from('weekly_reports').update({
          status: 'UNDER_REVIEW',
          ai_review: invoiceAI.summary,
          ai_flags: { invoice: invoiceAI.flags, report: reportAI.flags },
        }).eq('id', report.id)

        await supabase.from('contractors').update({
          budget_used: (contractor.budget_used || 0) + data.invoiceAmount,
        }).eq('id', contractor.id)
      } catch (err) {
        console.error('AI analysis failed:', err)
        await supabase.from('invoices').insert({
          contractor_id: contractor.id,
          organization_id: user.organization_id,
          report_id: report.id,
          amount: data.invoiceAmount,
          hours_worked: data.hoursWorked,
          implied_rate: data.invoiceAmount / data.hoursWorked,
          status: 'UNDER_REVIEW',
          ai_analysis: 'AI analysis pending.',
        })
      }
    }

    runAI() // fire and forget

    await auditLog({ organization_id: user.organization_id, user_id: user.id, action: 'SUBMITTED', resource_type: 'weekly_report', resource_id: report.id })

    return NextResponse.json({ success: true, reportId: report.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
