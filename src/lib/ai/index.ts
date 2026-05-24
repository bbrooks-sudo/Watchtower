import Anthropic from '@anthropic-ai/sdk'
import type { AIReviewResult, AIFlag, AIFlagType, RiskLevel, ExtractedInvoiceData } from '@/types'

const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY || "placeholder" })

// ── Invoice OCR Extraction ────────────────────────────────────

export async function extractInvoiceData(fileUrl: string): Promise<ExtractedInvoiceData> {
  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'text',
          text: `Extract all data from this invoice document. Return ONLY valid JSON with this exact structure:
{
  "vendor_name": string | null,
  "invoice_number": string | null,
  "invoice_date": string | null,
  "due_date": string | null,
  "line_items": [{ "description": string, "quantity": number, "unit_price": number, "amount": number }],
  "subtotal": number | null,
  "tax": number | null,
  "total": number,
  "hours": number | null,
  "project_reference": string | null,
  "confidence": number (0-1)
}
No markdown, no explanation, just JSON.`
        },
        {
          type: 'text',
          text: `Invoice URL: ${fileUrl}. If you cannot access the URL, return a structure with confidence: 0 and total: 0.`
        }
      ]
    }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim())
  } catch {
    return { line_items: [], total: 0, confidence: 0 }
  }
}

// ── AI Invoice Review Engine ──────────────────────────────────

export async function analyzeInvoice({
  contractor_name,
  agreed_rate,
  rate_ceiling,
  hours_worked,
  invoice_amount,
  invoice_number,
  deliverables,
  previous_invoices,
  report_summary,
  budget_remaining,
  line_items,
}: {
  contractor_name: string
  agreed_rate: number
  rate_ceiling: number
  hours_worked: number
  invoice_amount: number
  invoice_number?: string
  deliverables: string[]
  previous_invoices: Array<{ amount: number; hours: number; invoice_number?: string; date: string }>
  report_summary?: string
  budget_remaining?: number
  line_items?: Array<{ description: string; amount: number }>
}): Promise<AIReviewResult> {
  const implied_rate = hours_worked > 0 ? invoice_amount / hours_worked : 0
  const avg_previous = previous_invoices.length
    ? previous_invoices.reduce((a, b) => a + b.amount, 0) / previous_invoices.length
    : null
  const duplicate_numbers = invoice_number
    ? previous_invoices.filter(i => i.invoice_number === invoice_number)
    : []

  const prompt = `You are Watchtower's financial compliance AI. Analyze this contractor invoice for risk and anomalies.

CONTRACTOR: ${contractor_name}
AGREED RATE: $${agreed_rate}/hr
CFO RATE CEILING: $${rate_ceiling}/hr
HOURS THIS WEEK: ${hours_worked}
INVOICE AMOUNT: $${invoice_amount}
IMPLIED RATE: $${implied_rate.toFixed(2)}/hr
INVOICE NUMBER: ${invoice_number || 'not provided'}
${budget_remaining !== undefined ? `BUDGET REMAINING: $${budget_remaining}` : ''}

DELIVERABLES REPORTED:
${deliverables.length ? deliverables.map(d => `- ${d}`).join('\n') : 'None listed'}

${report_summary ? `WEEKLY REPORT SUMMARY: "${report_summary}"` : 'No weekly report linked'}

${line_items?.length ? `LINE ITEMS:\n${line_items.map(l => `- ${l.description}: $${l.amount}`).join('\n')}` : ''}

HISTORICAL CONTEXT:
- Previous invoices (last ${previous_invoices.length}): ${previous_invoices.map(i => `$${i.amount} (${i.hours}h)`).join(', ') || 'none'}
- Average previous: ${avg_previous ? `$${avg_previous.toFixed(0)}` : 'N/A'}
${duplicate_numbers.length ? `⚠ DUPLICATE INVOICE NUMBER DETECTED` : ''}

Analyze for:
1. Rate ceiling violations (implied rate vs $${rate_ceiling}/hr ceiling)  
2. Duplicate invoice numbers
3. Hours vs deliverables mismatch (are hours reasonable for what was described?)
4. Significant spend spikes vs historical average (>50% increase = flag)
5. Vague or missing work descriptions
6. Duplicate line items
7. Budget overrun risk
8. Suspicious patterns

IMPORTANT: AI findings assist human review — never replace it. Be precise and evidence-based.

Return ONLY valid JSON:
{
  "risk_level": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "approved": boolean,
  "flags": [
    {
      "type": "RATE_SPIKE" | "DUPLICATE_INVOICE" | "HOURS_MISMATCH" | "VAGUE_DESCRIPTION" | "MISSING_REPORT" | "SPEND_SPIKE" | "DUPLICATE_LINE_ITEM" | "CEILING_EXCEEDED" | "BUDGET_WARNING" | "SUSPICIOUS_PATTERN",
      "severity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
      "description": string,
      "evidence": string
    }
  ],
  "summary": string (1-2 sentences, plain English for business users),
  "recommendations": [string],
  "compared_to_report": boolean,
  "historical_analysis": string,
  "processed_at": "${new Date().toISOString()}"
}`

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim())
  } catch {
    return {
      risk_level: 'MEDIUM' as RiskLevel,
      approved: false,
      flags: [],
      summary: 'AI analysis unavailable. Manual review required.',
      recommendations: ['Review invoice manually'],
      compared_to_report: false,
      historical_analysis: 'Unable to complete analysis.',
      processed_at: new Date().toISOString()
    }
  }
}

// ── AI Chat on Reports ────────────────────────────────────────

export async function chatWithReports(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  context: string
): Promise<string> {
  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1000,
    system: `You are Watchtower's AI assistant for contractor management and financial oversight.

You have access to real-time data about this week's contractor activity:

${context}

Your job:
- Answer questions about contractor reports, invoices, flags, and spend
- Be concise, financially precise, and actionable
- Use specific numbers from the data
- Flag concerns clearly
- Recommend actions when appropriate
- Max 3 sentences unless a list is genuinely clearer

You are talking to an owner, manager, or CFO — not a contractor.`,
    messages
  })

  return response.content[0].type === 'text'
    ? response.content[0].text
    : 'Unable to respond at this time.'
}

// ── Report Quality Analysis ───────────────────────────────────

export async function analyzeReport({
  summary,
  deliverables,
  hours,
  previous_summaries,
}: {
  summary: string
  deliverables: string[]
  hours: number
  previous_summaries: string[]
}): Promise<{ is_vague: boolean; is_duplicate: boolean; quality_score: number; flags: Array<{ type: string; description: string }>; summary: string }> {
  const prompt = `Analyze this weekly contractor report for quality issues.

CURRENT REPORT:
Summary: "${summary}"
Deliverables: ${deliverables.join(', ') || 'none listed'}
Hours: ${hours}

PREVIOUS SUMMARIES (last ${previous_summaries.length}):
${previous_summaries.map((s, i) => `${i + 1}. "${s}"`).join('\n') || 'None'}

Check for:
1. Vague descriptions (e.g. "worked on project", "various tasks")
2. Near-duplicate content vs previous weeks (>70% similar = flag)
3. Hours vs deliverable ratio
4. Missing deliverables

Return ONLY valid JSON:
{
  "is_vague": boolean,
  "is_duplicate": boolean,
  "quality_score": number (0-100),
  "flags": [{ "type": string, "description": string }],
  "summary": string (1 sentence assessment)
}`

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 800,
    messages: [{ role: 'user', content: prompt }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
  try {
    return JSON.parse(text.replace(/```json|```/g, '').trim())
  } catch {
    return { is_vague: false, is_duplicate: false, quality_score: 50, flags: [], summary: 'Analysis unavailable.' }
  }
}
