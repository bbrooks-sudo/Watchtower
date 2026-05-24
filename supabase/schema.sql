-- ============================================================
-- WATCHTOWER — COMPLETE SUPABASE DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- for text search

-- ── Enums ────────────────────────────────────────────────────
create type user_role as enum ('SUPER_ADMIN', 'COMPANY_ADMIN', 'FINANCE', 'OPERATIONS', 'CONTRACTOR');
create type contractor_status as enum ('ONBOARDING', 'ACTIVE', 'INACTIVE', 'TERMINATED');
create type onboarding_step as enum ('INVITED', 'ACCOUNT_CREATED', 'TAX_FORM_UPLOADED', 'INSURANCE_UPLOADED', 'AGREEMENT_SIGNED', 'CFO_APPROVED', 'COMPLETE');
create type invoice_status as enum ('DRAFT', 'SUBMITTED', 'PROCESSING', 'UNDER_REVIEW', 'FLAGGED', 'APPROVED', 'REJECTED', 'EXPORTED', 'PAID');
create type report_status as enum ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REVISION_REQUESTED', 'REJECTED');
create type risk_level as enum ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
create type audit_action as enum ('CREATED', 'UPDATED', 'DELETED', 'SUBMITTED', 'APPROVED', 'REJECTED', 'FLAGGED', 'UPLOADED', 'DOWNLOADED', 'EXPORTED', 'LOGIN', 'LOGOUT', 'INVITED');
create type document_type as enum ('W9', 'W8', 'INSURANCE', 'AGREEMENT', 'OTHER');
create type document_status as enum ('PENDING', 'APPROVED', 'EXPIRED', 'REJECTED');
create type approval_status as enum ('PENDING', 'APPROVED', 'REJECTED', 'SKIPPED');
create type plan_type as enum ('STARTER', 'GROWTH', 'ENTERPRISE');

-- ── Organizations ─────────────────────────────────────────────
create table organizations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  logo_url text,
  billing_email text,
  plan plan_type not null default 'STARTER',
  settings jsonb not null default '{
    "approval_thresholds": {"manager_only": 2000, "manager_finance": 10000, "executive": 10000},
    "weekly_report_due_day": 5,
    "require_tax_forms": true,
    "require_insurance": false,
    "ai_auto_flag": true,
    "notification_emails": []
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Users ─────────────────────────────────────────────────────
-- Note: Supabase auth.users handles authentication
-- This extends it with app-specific fields
create table users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  role user_role not null default 'CONTRACTOR',
  organization_id uuid references organizations(id) on delete cascade,
  is_active boolean not null default true,
  last_sign_in timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Contractors ───────────────────────────────────────────────
create table contractors (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references users(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  role_title text not null,
  department text,
  agreed_rate numeric(10,2) not null,
  rate_ceiling numeric(10,2) not null,
  budget_total numeric(12,2) not null default 0,
  budget_used numeric(12,2) not null default 0,
  status contractor_status not null default 'ONBOARDING',
  onboarding_step onboarding_step not null default 'INVITED',
  tax_form_url text,
  tax_form_type text check (tax_form_type in ('W9', 'W8')),
  insurance_url text,
  insurance_expires_at date,
  agreement_url text,
  agreement_signed_at timestamptz,
  cfo_approved_at timestamptz,
  cfo_approved_by uuid references users(id),
  cfo_notes text,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Compliance Documents ───────────────────────────────────────
create table compliance_documents (
  id uuid primary key default uuid_generate_v4(),
  contractor_id uuid not null references contractors(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  type document_type not null,
  file_url text not null,
  file_name text not null,
  file_size_bytes bigint,
  expires_at date,
  status document_status not null default 'PENDING',
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- ── Weekly Reports ────────────────────────────────────────────
create table weekly_reports (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  contractor_id uuid not null references contractors(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  summary text not null,
  deliverables text[] not null default '{}',
  hours_worked numeric(5,2) not null,
  file_url text,
  file_name text,
  status report_status not null default 'SUBMITTED',
  ai_review jsonb,
  reviewed_by uuid references users(id),
  reviewed_at timestamptz,
  revision_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(contractor_id, week_start)
);

-- ── Invoices ──────────────────────────────────────────────────
create table invoices (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  contractor_id uuid not null references contractors(id) on delete cascade,
  report_id uuid references weekly_reports(id),
  invoice_number text,
  invoice_date date,
  due_date date,
  amount numeric(12,2) not null,
  tax_amount numeric(10,2) default 0,
  total_amount numeric(12,2) not null,
  hours_billed numeric(6,2),
  implied_rate numeric(8,2),
  description text,
  status invoice_status not null default 'SUBMITTED',
  file_url text,
  file_name text,
  extracted_data jsonb,
  ai_review jsonb,
  risk_level risk_level,
  current_approval_step integer not null default 0,
  approved_by text[],
  approved_at timestamptz,
  rejected_by uuid references users(id),
  rejected_at timestamptz,
  rejection_reason text,
  paid_at timestamptz,
  qbo_invoice_id text,
  qbo_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Invoice Line Items ────────────────────────────────────────
create table invoice_line_items (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  quantity numeric(8,2) not null default 1,
  unit_price numeric(10,2) not null,
  amount numeric(12,2) not null,
  category text,
  created_at timestamptz not null default now()
);

-- ── Approval Rules ────────────────────────────────────────────
create table approval_rules (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  min_amount numeric(12,2) not null default 0,
  max_amount numeric(12,2),
  steps jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── Approvals ─────────────────────────────────────────────────
create table approvals (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  step integer not null,
  approver_id uuid references users(id),
  approver_role user_role not null,
  status approval_status not null default 'PENDING',
  notes text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── Broadcasts ────────────────────────────────────────────────
create table broadcasts (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  sent_by_id uuid not null references users(id),
  subject text not null,
  body text not null,
  requires_ack boolean not null default true,
  recipient_count integer not null default 0,
  sent_at timestamptz not null default now()
);

create table broadcast_acks (
  id uuid primary key default uuid_generate_v4(),
  broadcast_id uuid not null references broadcasts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  acked_at timestamptz not null default now(),
  unique(broadcast_id, user_id)
);

-- ── Audit Logs ────────────────────────────────────────────────
-- Immutable — no RLS update/delete
create table audit_logs (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid references users(id),
  action audit_action not null,
  resource_type text not null,
  resource_id text not null,
  metadata jsonb,
  ip_address inet,
  created_at timestamptz not null default now()
);

-- ── Notifications ─────────────────────────────────────────────
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ── Integrations ──────────────────────────────────────────────
create table integrations (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  type text not null, -- 'quickbooks', 'slack', 'docusign'
  is_active boolean not null default false,
  credentials jsonb, -- encrypted in application layer
  settings jsonb,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(organization_id, type)
);

-- ── Sync Logs ─────────────────────────────────────────────────
create table sync_logs (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  integration_id uuid not null references integrations(id) on delete cascade,
  type text not null,
  status text not null, -- 'success', 'failed', 'partial'
  records_synced integer default 0,
  error_message text,
  metadata jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ── Invite Tokens ─────────────────────────────────────────────
create table invite_tokens (
  id uuid primary key default uuid_generate_v4(),
  organization_id uuid not null references organizations(id) on delete cascade,
  invited_by uuid not null references users(id),
  email text not null,
  role user_role not null default 'CONTRACTOR',
  token text unique not null default encode(gen_random_bytes(32), 'hex'),
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================

create index idx_users_organization on users(organization_id);
create index idx_users_role on users(role);
create index idx_contractors_organization on contractors(organization_id);
create index idx_contractors_status on contractors(status);
create index idx_contractors_user on contractors(user_id);
create index idx_invoices_organization on invoices(organization_id);
create index idx_invoices_contractor on invoices(contractor_id);
create index idx_invoices_status on invoices(status);
create index idx_invoices_created on invoices(created_at desc);
create index idx_reports_organization on weekly_reports(organization_id);
create index idx_reports_contractor on weekly_reports(contractor_id);
create index idx_reports_week on weekly_reports(week_start desc);
create index idx_audit_logs_organization on audit_logs(organization_id);
create index idx_audit_logs_resource on audit_logs(resource_type, resource_id);
create index idx_audit_logs_created on audit_logs(created_at desc);
create index idx_notifications_user on notifications(user_id, read_at);
create index idx_broadcasts_organization on broadcasts(organization_id);
create index idx_approvals_invoice on approvals(invoice_id);
create index idx_compliance_contractor on compliance_documents(contractor_id);

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================

create or replace function update_updated_at()
returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

create trigger trg_organizations_updated before update on organizations for each row execute function update_updated_at();
create trigger trg_users_updated before update on users for each row execute function update_updated_at();
create trigger trg_contractors_updated before update on contractors for each row execute function update_updated_at();
create trigger trg_invoices_updated before update on invoices for each row execute function update_updated_at();
create trigger trg_reports_updated before update on weekly_reports for each row execute function update_updated_at();
create trigger trg_integrations_updated before update on integrations for each row execute function update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table organizations enable row level security;
alter table users enable row level security;
alter table contractors enable row level security;
alter table compliance_documents enable row level security;
alter table weekly_reports enable row level security;
alter table invoices enable row level security;
alter table invoice_line_items enable row level security;
alter table approvals enable row level security;
alter table approval_rules enable row level security;
alter table broadcasts enable row level security;
alter table broadcast_acks enable row level security;
alter table audit_logs enable row level security;
alter table notifications enable row level security;
alter table integrations enable row level security;
alter table invite_tokens enable row level security;

-- Helper: get current user's organization_id
create or replace function get_my_org_id()
returns uuid as $$
  select organization_id from users where id = auth.uid()
$$ language sql security definer;

-- Helper: get current user's role
create or replace function get_my_role()
returns user_role as $$
  select role from users where id = auth.uid()
$$ language sql security definer;

-- Helper: is admin or finance
create or replace function is_privileged()
returns boolean as $$
  select role in ('SUPER_ADMIN', 'COMPANY_ADMIN', 'FINANCE', 'OPERATIONS')
  from users where id = auth.uid()
$$ language sql security definer;

-- ── Organizations ─────────────────────────────────────────────
create policy "Users see their own org" on organizations
  for select using (id = get_my_org_id());

create policy "Admins can update org" on organizations
  for update using (
    id = get_my_org_id() and
    get_my_role() in ('SUPER_ADMIN', 'COMPANY_ADMIN')
  );

-- ── Users ─────────────────────────────────────────────────────
create policy "Users see org members" on users
  for select using (organization_id = get_my_org_id());

create policy "Users update own profile" on users
  for update using (id = auth.uid());

create policy "Admins can update any user" on users
  for update using (
    organization_id = get_my_org_id() and
    get_my_role() in ('SUPER_ADMIN', 'COMPANY_ADMIN')
  );

-- ── Contractors ───────────────────────────────────────────────
create policy "Privileged users see all contractors in org" on contractors
  for select using (
    organization_id = get_my_org_id() and is_privileged()
  );

create policy "Contractors see own record" on contractors
  for select using (user_id = auth.uid());

create policy "Privileged can insert contractors" on contractors
  for insert with check (
    organization_id = get_my_org_id() and is_privileged()
  );

create policy "Privileged can update contractors" on contractors
  for update using (
    organization_id = get_my_org_id() and is_privileged()
  );

-- ── Weekly Reports ────────────────────────────────────────────
create policy "Privileged see all org reports" on weekly_reports
  for select using (
    organization_id = get_my_org_id() and is_privileged()
  );

create policy "Contractors see own reports" on weekly_reports
  for select using (
    contractor_id in (select id from contractors where user_id = auth.uid())
  );

create policy "Contractors submit reports" on weekly_reports
  for insert with check (
    contractor_id in (select id from contractors where user_id = auth.uid()) and
    organization_id = get_my_org_id()
  );

create policy "Privileged can update reports" on weekly_reports
  for update using (
    organization_id = get_my_org_id() and is_privileged()
  );

-- ── Invoices ──────────────────────────────────────────────────
create policy "Privileged see all org invoices" on invoices
  for select using (
    organization_id = get_my_org_id() and is_privileged()
  );

create policy "Contractors see own invoices" on invoices
  for select using (
    contractor_id in (select id from contractors where user_id = auth.uid())
  );

create policy "Contractors submit invoices" on invoices
  for insert with check (
    contractor_id in (select id from contractors where user_id = auth.uid()) and
    organization_id = get_my_org_id()
  );

create policy "Privileged can update invoices" on invoices
  for update using (
    organization_id = get_my_org_id() and is_privileged()
  );

-- ── Invoice Line Items ────────────────────────────────────────
create policy "See line items via invoice access" on invoice_line_items
  for select using (
    invoice_id in (select id from invoices where organization_id = get_my_org_id())
  );

-- ── Approvals ─────────────────────────────────────────────────
create policy "Privileged see approvals" on approvals
  for select using (
    invoice_id in (select id from invoices where organization_id = get_my_org_id()) and
    is_privileged()
  );

create policy "Approvers can update" on approvals
  for update using (
    approver_id = auth.uid() or
    (invoice_id in (select id from invoices where organization_id = get_my_org_id()) and is_privileged())
  );

-- ── Broadcasts ────────────────────────────────────────────────
create policy "Org members see broadcasts" on broadcasts
  for select using (organization_id = get_my_org_id());

create policy "Privileged can send broadcasts" on broadcasts
  for insert with check (
    organization_id = get_my_org_id() and is_privileged()
  );

-- ── Broadcast Acks ────────────────────────────────────────────
create policy "Users see own acks" on broadcast_acks
  for select using (user_id = auth.uid());

create policy "Privileged see all acks" on broadcast_acks
  for select using (
    broadcast_id in (select id from broadcasts where organization_id = get_my_org_id()) and
    is_privileged()
  );

create policy "Users can ack" on broadcast_acks
  for insert with check (user_id = auth.uid());

-- ── Audit Logs ────────────────────────────────────────────────
create policy "Privileged see audit logs" on audit_logs
  for select using (
    organization_id = get_my_org_id() and is_privileged()
  );

-- Audit logs: INSERT only via service role (no user-facing insert RLS)
create policy "Service role inserts audit logs" on audit_logs
  for insert with check (true); -- Service role bypasses RLS

-- ── Notifications ─────────────────────────────────────────────
create policy "Users see own notifications" on notifications
  for select using (user_id = auth.uid());

create policy "Users mark own read" on notifications
  for update using (user_id = auth.uid());

-- ── Compliance Documents ─────────────────────────────────────
create policy "Privileged see compliance docs" on compliance_documents
  for select using (
    organization_id = get_my_org_id() and is_privileged()
  );

create policy "Contractors see own docs" on compliance_documents
  for select using (
    contractor_id in (select id from contractors where user_id = auth.uid())
  );

create policy "Contractors upload docs" on compliance_documents
  for insert with check (
    contractor_id in (select id from contractors where user_id = auth.uid())
  );

-- ── Integrations ──────────────────────────────────────────────
create policy "Admins manage integrations" on integrations
  for all using (
    organization_id = get_my_org_id() and
    get_my_role() in ('SUPER_ADMIN', 'COMPANY_ADMIN', 'FINANCE')
  );

-- ── Invite Tokens ─────────────────────────────────────────────
create policy "Admins manage invites" on invite_tokens
  for all using (
    organization_id = get_my_org_id() and is_privileged()
  );

-- ============================================================
-- SEED DATA: DEFAULT APPROVAL RULES
-- (Run after organization is created)
-- ============================================================

-- insert into approval_rules (organization_id, name, min_amount, max_amount, steps, is_active)
-- values
-- ('{org_id}', 'Small invoices', 0, 1999.99, '[{"step":1,"role":"OPERATIONS","label":"Manager approval"}]', true),
-- ('{org_id}', 'Medium invoices', 2000, 9999.99, '[{"step":1,"role":"OPERATIONS","label":"Manager approval"},{"step":2,"role":"FINANCE","label":"Finance approval"}]', true),
-- ('{org_id}', 'Large invoices', 10000, null, '[{"step":1,"role":"OPERATIONS","label":"Manager approval"},{"step":2,"role":"FINANCE","label":"Finance approval"},{"step":3,"role":"COMPANY_ADMIN","label":"Executive approval"}]', true);

-- ============================================================
-- SUPABASE STORAGE BUCKETS
-- Run in Supabase Storage settings or via management API
-- ============================================================

-- Buckets needed:
-- invoices        (private, 50MB limit, pdf/img only)
-- compliance-docs (private, 20MB limit, pdf only)
-- report-files    (private, 20MB limit)
-- avatars         (public, 2MB limit, img only)

-- ============================================================
-- AUTH TRIGGER: Auto-create user profile on signup
-- ============================================================

create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, full_name, role, organization_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'CONTRACTOR'),
    (new.raw_user_meta_data->>'organization_id')::uuid
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
