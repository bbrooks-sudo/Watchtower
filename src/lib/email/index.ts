import { Resend } from 'resend'

const getResend = () => new Resend(process.env.RESEND_API_KEY || "re_placeholder")
const FROM = 'Watchtower <noreply@watchtowerhq.com>'

export async function sendInviteEmail({
  to,
  inviterName,
  orgName,
  inviteUrl,
}: {
  to: string
  inviterName: string
  orgName: string
  inviteUrl: string
}) {
  return getResend().emails.send({
    from: FROM,
    to,
    subject: `You've been invited to Watchtower by ${orgName}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        <div style="background: #0A2240; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 32px;">
          <div style="width: 24px; height: 24px; background: #E8A020; border-radius: 6px; display: inline-block; margin-bottom: 12px;"></div>
          <h1 style="color: #fff; font-size: 22px; margin: 0;">Watchtower</h1>
          <p style="color: rgba(255,255,255,0.6); font-size: 12px; margin: 4px 0 0;">Contractor OS</p>
        </div>
        <h2 style="color: #0A2240; font-size: 20px; margin-bottom: 12px;">You've been invited</h2>
        <p style="color: #7A8FA6; font-size: 14px; line-height: 1.7; margin-bottom: 24px;">
          <strong>${inviterName}</strong> has invited you to join <strong>${orgName}</strong> on Watchtower — the contractor operations platform.
        </p>
        <a href="${inviteUrl}" style="display: inline-block; background: #E8A020; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px;">Accept invitation →</a>
        <p style="color: #7A8FA6; font-size: 11px; margin-top: 32px;">This link expires in 7 days.</p>
      </div>
    `,
  })
}

export async function sendReportReminderEmail({
  to,
  contractorName,
  weekRange,
  submitUrl,
}: {
  to: string
  contractorName: string
  weekRange: string
  submitUrl: string
}) {
  return getResend().emails.send({
    from: FROM,
    to,
    subject: `⏰ Weekly report due — ${weekRange}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="color: #0A2240;">Hi ${contractorName},</h2>
        <p style="color: #7A8FA6; font-size: 14px; line-height: 1.7;">Your weekly report for <strong>${weekRange}</strong> is due today. Please submit it as soon as possible to avoid delays in invoice processing.</p>
        <a href="${submitUrl}" style="display: inline-block; background: #0F3460; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; margin-top: 16px;">Submit report →</a>
      </div>
    `,
  })
}

export async function sendApprovalNotificationEmail({
  to,
  approverName,
  contractorName,
  invoiceAmount,
  reviewUrl,
}: {
  to: string
  approverName: string
  contractorName: string
  invoiceAmount: number
  reviewUrl: string
}) {
  return getResend().emails.send({
    from: FROM,
    to,
    subject: `Invoice requires your approval — ${contractorName}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="color: #0A2240;">Hi ${approverName},</h2>
        <p style="color: #7A8FA6; font-size: 14px; line-height: 1.7;">An invoice from <strong>${contractorName}</strong> for <strong>$${invoiceAmount.toLocaleString()}</strong> is awaiting your approval.</p>
        <a href="${reviewUrl}" style="display: inline-block; background: #E8A020; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; margin-top: 16px;">Review invoice →</a>
      </div>
    `,
  })
}

export async function sendInvoiceStatusEmail({
  to,
  contractorName,
  status,
  amount,
  notes,
  dashboardUrl,
}: {
  to: string
  contractorName: string
  status: 'APPROVED' | 'REJECTED' | 'REVISION_REQUESTED'
  amount: number
  notes?: string
  dashboardUrl: string
}) {
  const statusLabels = {
    APPROVED: { emoji: '✅', label: 'approved', color: '#27AE60' },
    REJECTED: { emoji: '❌', label: 'rejected', color: '#C0392B' },
    REVISION_REQUESTED: { emoji: '✏️', label: 'needs revision', color: '#E8A020' },
  }
  const s = statusLabels[status]

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `${s.emoji} Invoice ${s.label} — $${amount.toLocaleString()}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="color: #0A2240;">Hi ${contractorName},</h2>
        <p style="color: #7A8FA6; font-size: 14px; line-height: 1.7;">Your invoice for <strong>$${amount.toLocaleString()}</strong> has been <strong style="color: ${s.color};">${s.label}</strong>.</p>
        ${notes ? `<div style="background: #F7F6F2; border-left: 3px solid ${s.color}; padding: 12px 16px; border-radius: 4px; margin: 16px 0; font-size: 13px; color: #0A2240;">${notes}</div>` : ''}
        <a href="${dashboardUrl}" style="display: inline-block; background: #0F3460; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; margin-top: 16px;">View in Watchtower →</a>
      </div>
    `,
  })
}

export async function sendBroadcastEmail({
  to,
  subject,
  body,
  ackUrl,
  requiresAck,
}: {
  to: string
  subject: string
  body: string
  ackUrl?: string
  requiresAck: boolean
}) {
  return getResend().emails.send({
    from: FROM,
    to,
    subject: `[Watchtower] ${subject}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        <div style="background: #0A2240; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px; display: flex; align-items: center; gap: 10px;">
          <span style="color: #E8A020; font-size: 16px;">◉</span>
          <span style="color: #fff; font-size: 13px; font-weight: 600;">Notice from Watchtower</span>
        </div>
        <h2 style="color: #0A2240; font-size: 18px;">${subject}</h2>
        <div style="color: #7A8FA6; font-size: 14px; line-height: 1.8; margin: 16px 0; white-space: pre-wrap;">${body}</div>
        ${requiresAck && ackUrl ? `
          <div style="margin-top: 24px; padding: 16px; background: #FEF3CD; border-radius: 8px; border: 0.5px solid #F5C842;">
            <p style="color: #8A5A00; font-size: 13px; margin: 0 0 12px;"><strong>Action required:</strong> Please acknowledge receipt of this notice.</p>
            <a href="${ackUrl}" style="display: inline-block; background: #27AE60; color: #fff; text-decoration: none; padding: 10px 24px; border-radius: 8px; font-weight: 600; font-size: 13px;">✓ Confirm acknowledgement</a>
          </div>
        ` : ''}
      </div>
    `,
  })
}

export async function sendComplianceExpirationEmail({
  to,
  contractorName,
  documentType,
  expiresAt,
  uploadUrl,
}: {
  to: string
  contractorName: string
  documentType: string
  expiresAt: string
  uploadUrl: string
}) {
  return getResend().emails.send({
    from: FROM,
    to,
    subject: `⚠️ Compliance document expiring soon — ${documentType}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="color: #0A2240;">Hi ${contractorName},</h2>
        <p style="color: #7A8FA6; font-size: 14px; line-height: 1.7;">Your <strong>${documentType}</strong> expires on <strong>${expiresAt}</strong>. Please upload a renewed document to maintain active status.</p>
        <a href="${uploadUrl}" style="display: inline-block; background: #E8A020; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; margin-top: 16px;">Upload document →</a>
      </div>
    `,
  })
}
