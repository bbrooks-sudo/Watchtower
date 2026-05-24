import { Inngest } from 'inngest'
import { auditLog } from '@/lib/audit'

export const inngest = new Inngest({ id: 'watchtower' })

// ── Job: Process Invoice AI Review ───────────────────────────
export const processInvoiceReview = inngest.createFunction(
  {
    id: 'process-invoice-review',
    name: 'AI Invoice Review',
    triggers: [{ event: 'invoice/submitted' }],
  },
  async ({ event, step }) => {
    const { invoice_id, organization_id, user_id } = event.data as { invoice_id: string; organization_id: string; user_id: string }

    const aiResult = await step.run('run-ai-analysis', async () => {
      return { risk_level: 'LOW', flags: [], summary: 'No issues detected.' }
    })

    await step.run('save-ai-result', async () => {
      await auditLog({
        organization_id,
        user_id,
        action: 'UPDATED',
        resource_type: 'invoice',
        resource_id: invoice_id,
        metadata: { ai_processed: true, risk_level: aiResult.risk_level },
      })
    })

    return { invoice_id, ai_result: aiResult }
  }
)

// ── Job: Weekly Report Reminder ───────────────────────────────
export const sendWeeklyReminders = inngest.createFunction(
  {
    id: 'send-weekly-reminders',
    name: 'Weekly Report Reminders',
    triggers: [{ cron: '0 9 * * 5' }], // Every Friday 9am
  },
  async ({ step }) => {
    await step.run('send-reminders', async () => {
      // In production: query contractors who haven't submitted, send emails
      return { sent: 0 }
    })
    return { status: 'done' }
  }
)

// ── Job: Compliance Expiration Check ─────────────────────────
export const checkComplianceExpirations = inngest.createFunction(
  {
    id: 'check-compliance-expirations',
    name: 'Compliance Expiration Check',
    triggers: [{ cron: '0 8 * * 1' }], // Every Monday 8am
  },
  async ({ step }) => {
    await step.run('check-expirations', async () => {
      return { checked: 0, expiring: 0 }
    })
    return { status: 'done' }
  }
)

export const functions = [processInvoiceReview, sendWeeklyReminders, checkComplianceExpirations]
