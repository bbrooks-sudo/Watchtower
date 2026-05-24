import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { chatWithReports } from '@/lib/ai'

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createClient()
    const { messages } = await req.json()

    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1)
    weekStart.setHours(0,0,0,0)

    const [{ data: reports }, { data: notSubmitted }] = await Promise.all([
      supabase.from('weekly_reports')
        .select('hours_worked,status,summary,contractors(users(full_name)),invoices(amount,status,ai_analysis)')
        .eq('organization_id', user.organization_id)
        .gte('week_start', weekStart.toISOString()),
      supabase.from('contractors')
        .select('users(full_name)')
        .eq('organization_id', user.organization_id)
        .eq('status', 'ACTIVE')
        .filter('id', 'not.in', `(select contractor_id from weekly_reports where week_start >= '${weekStart.toISOString()}' and organization_id = '${user.organization_id}')`)
        .limit(10),
    ])

    const totalInvoiced = (reports||[]).reduce((s: number, r: any) => s + (r.invoices?.[0]?.amount || 0), 0)
    const flagged = (reports||[]).filter((r: any) => r.status === 'FLAGGED' || r.invoices?.[0]?.status === 'FLAGGED')

    const context = `
WEEK: ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
ORGANIZATION: ${user.organization_id}

REPORTS SUBMITTED (${(reports||[]).length}):
${(reports||[]).map((r: any) => `- ${r.contractors?.users?.full_name}: ${r.hours_worked}h, $${r.invoices?.[0]?.amount || 0}, status: ${r.status}${r.invoices?.[0]?.ai_analysis ? ', AI: ' + r.invoices[0].ai_analysis.slice(0,80) : ''}`).join('\n')}

NOT SUBMITTED (${(notSubmitted||[]).length}): ${(notSubmitted||[]).map((c: any) => c.users?.full_name).join(', ') || 'None'}

TOTAL INVOICED: $${totalInvoiced.toLocaleString()}
FLAGGED: ${flagged.length} invoice(s)
`.trim()

    const reply = await chatWithReports(
      messages.map((m: any) => ({ role: m.role, content: m.content })),
      context
    )
    return NextResponse.json({ reply })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
