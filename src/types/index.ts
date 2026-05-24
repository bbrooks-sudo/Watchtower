// ============================================================
// WATCHTOWER — CORE TYPE DEFINITIONS
// ============================================================

export type UserRole = 'SUPER_ADMIN' | 'COMPANY_ADMIN' | 'FINANCE' | 'OPERATIONS' | 'CONTRACTOR'

export type ContractorStatus = 'ONBOARDING' | 'ACTIVE' | 'INACTIVE' | 'TERMINATED'

export type OnboardingStep =
  | 'INVITED'
  | 'ACCOUNT_CREATED'
  | 'TAX_FORM_UPLOADED'
  | 'INSURANCE_UPLOADED'
  | 'AGREEMENT_SIGNED'
  | 'CFO_APPROVED'
  | 'COMPLETE'

export type InvoiceStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PROCESSING'
  | 'UNDER_REVIEW'
  | 'FLAGGED'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPORTED'
  | 'PAID'

export type ReportStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REVISION_REQUESTED' | 'REJECTED'

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type AuditAction =
  | 'CREATED' | 'UPDATED' | 'DELETED'
  | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'FLAGGED'
  | 'UPLOADED' | 'DOWNLOADED' | 'EXPORTED'
  | 'LOGIN' | 'LOGOUT' | 'INVITED'

// ── Database Row Types ────────────────────────────────────────

export interface Organization {
  id: string
  name: string
  slug: string
  logo_url?: string
  billing_email?: string
  plan: 'STARTER' | 'GROWTH' | 'ENTERPRISE'
  settings: OrganizationSettings
  created_at: string
  updated_at: string
}

export interface OrganizationSettings {
  approval_thresholds: {
    manager_only: number      // e.g. 2000
    manager_finance: number   // e.g. 10000
    executive: number         // e.g. 10000+
  }
  weekly_report_due_day: number // 0=Sun..6=Sat, default 5=Fri
  require_tax_forms: boolean
  require_insurance: boolean
  ai_auto_flag: boolean
  notification_emails: string[]
}

export interface User {
  id: string
  email: string
  full_name: string
  avatar_url?: string
  role: UserRole
  organization_id: string
  is_active: boolean
  last_sign_in?: string
  created_at: string
  updated_at: string
}

export interface Contractor {
  id: string
  user_id: string
  organization_id: string
  role_title: string
  department?: string
  agreed_rate: number
  rate_ceiling: number
  budget_total: number
  budget_used: number
  status: ContractorStatus
  onboarding_step: OnboardingStep
  tax_form_url?: string
  tax_form_type?: 'W9' | 'W8'
  insurance_url?: string
  insurance_expires_at?: string
  agreement_url?: string
  agreement_signed_at?: string
  cfo_approved_at?: string
  cfo_approved_by?: string
  cfo_notes?: string
  start_date?: string
  end_date?: string
  notes?: string
  created_at: string
  updated_at: string
  // Joined
  user?: User
}

export interface Invoice {
  id: string
  organization_id: string
  contractor_id: string
  report_id?: string
  invoice_number?: string
  invoice_date?: string
  due_date?: string
  amount: number
  tax_amount?: number
  total_amount: number
  hours_billed?: number
  implied_rate?: number
  description?: string
  status: InvoiceStatus
  file_url?: string
  file_name?: string
  extracted_data?: ExtractedInvoiceData
  ai_review?: AIReviewResult
  current_approval_step: number
  approved_by?: string[]
  approved_at?: string
  rejected_by?: string
  rejected_at?: string
  rejection_reason?: string
  paid_at?: string
  qbo_invoice_id?: string
  created_at: string
  updated_at: string
  // Joined
  contractor?: Contractor & { user: User }
  line_items?: InvoiceLineItem[]
  approvals?: Approval[]
}

export interface InvoiceLineItem {
  id: string
  invoice_id: string
  description: string
  quantity: number
  unit_price: number
  amount: number
  category?: string
}

export interface ExtractedInvoiceData {
  vendor_name?: string
  invoice_number?: string
  invoice_date?: string
  due_date?: string
  line_items: Array<{
    description: string
    quantity: number
    unit_price: number
    amount: number
  }>
  subtotal?: number
  tax?: number
  total: number
  hours?: number
  project_reference?: string
  confidence: number
}

export interface AIReviewResult {
  risk_level: RiskLevel
  approved: boolean
  flags: AIFlag[]
  summary: string
  recommendations: string[]
  compared_to_report?: boolean
  historical_analysis?: string
  processed_at: string
}

export interface AIFlag {
  type: AIFlagType
  severity: RiskLevel
  description: string
  evidence?: string
}

export type AIFlagType =
  | 'RATE_SPIKE'
  | 'DUPLICATE_INVOICE'
  | 'HOURS_MISMATCH'
  | 'VAGUE_DESCRIPTION'
  | 'MISSING_REPORT'
  | 'SPEND_SPIKE'
  | 'DUPLICATE_LINE_ITEM'
  | 'CEILING_EXCEEDED'
  | 'BUDGET_WARNING'
  | 'SUSPICIOUS_PATTERN'

export interface WeeklyReport {
  id: string
  organization_id: string
  contractor_id: string
  week_start: string
  week_end: string
  summary: string
  deliverables: string[]
  hours_worked: number
  file_url?: string
  file_name?: string
  status: ReportStatus
  ai_review?: ReportAIReview
  reviewed_by?: string
  reviewed_at?: string
  revision_notes?: string
  created_at: string
  updated_at: string
  // Joined
  contractor?: Contractor & { user: User }
  invoice?: Invoice
}

export interface ReportAIReview {
  flags: Array<{ type: string; description: string }>
  quality_score: number
  is_vague: boolean
  is_duplicate: boolean
  summary: string
}

export interface Approval {
  id: string
  invoice_id: string
  step: number
  approver_id: string
  approver_role: UserRole
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED'
  notes?: string
  decided_at?: string
  created_at: string
  // Joined
  approver?: User
}

export interface ApprovalRule {
  id: string
  organization_id: string
  name: string
  min_amount: number
  max_amount?: number
  steps: ApprovalRuleStep[]
  is_active: boolean
}

export interface ApprovalRuleStep {
  step: number
  role: UserRole
  label: string
}

export interface Broadcast {
  id: string
  organization_id: string
  sent_by_id: string
  subject: string
  body: string
  requires_ack: boolean
  sent_at: string
  // Joined
  sent_by?: User
  acknowledgements?: BroadcastAck[]
}

export interface BroadcastAck {
  id: string
  broadcast_id: string
  user_id: string
  acked_at: string
  user?: User
}

export interface AuditLog {
  id: string
  organization_id: string
  user_id?: string
  action: AuditAction
  resource_type: string
  resource_id: string
  metadata?: Record<string, unknown>
  ip_address?: string
  created_at: string
  user?: User
}

export interface ComplianceDocument {
  id: string
  contractor_id: string
  organization_id: string
  type: 'W9' | 'W8' | 'INSURANCE' | 'AGREEMENT' | 'OTHER'
  file_url: string
  file_name: string
  expires_at?: string
  status: 'PENDING' | 'APPROVED' | 'EXPIRED' | 'REJECTED'
  reviewed_by?: string
  reviewed_at?: string
  created_at: string
}

// ── API Response Types ────────────────────────────────────────

export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

// ── Dashboard / Analytics Types ───────────────────────────────

export interface DashboardStats {
  active_contractors: number
  onboarding_contractors: number
  reports_this_week: number
  reports_expected: number
  pending_invoice_amount: number
  pending_invoice_count: number
  ai_flags_count: number
  ytd_spend: number
  budget_remaining: number
  saved_by_ai: number
}

export interface SpendByDepartment {
  department: string
  amount: number
  percentage: number
  contractor_count: number
}

export interface ContractorSpendSummary {
  contractor_id: string
  contractor_name: string
  total_paid: number
  pending: number
  ytd_invoices: number
  avg_weekly: number
  last_invoice_date?: string
}

// ── Session / Auth Types ──────────────────────────────────────

export interface WatchtowerSession {
  user: {
    id: string
    email: string
    full_name: string
    role: UserRole
    organization_id: string
    avatar_url?: string
  }
}
