# Watchtower — Contractor OS

> Every contractor. Always in view.

AI-powered contractor operations, invoice intelligence, and spend governance platform.

## Stack

- **Frontend**: Next.js 16 + TypeScript
- **Backend**: Supabase (PostgreSQL + Auth + Storage + RLS)
- **AI**: Anthropic Claude API
- **Email**: Resend
- **Jobs**: Inngest
- **Deploy**: Vercel

## Quick Start

### 1. Supabase Setup
1. Create a Supabase project at supabase.com
2. Go to SQL Editor → run the contents of `supabase/schema.sql`
3. Create storage buckets: `invoices`, `reports`, `compliance-docs`, `avatars`
4. Copy your URL, anon key, and service role key

### 2. Environment Variables
```bash
cp .env.example .env.local
# Fill in your values
```

### 3. Run locally
```bash
npm install
npm run dev
```

### 4. Deploy to Vercel
```bash
npx vercel --prod
# Add env vars in Vercel dashboard
```

## Roles

| Role | Access |
|------|--------|
| COMPANY_ADMIN | Full platform access |
| FINANCE | CFO portal, invoices, contractors |
| OPERATIONS | Contractors, reports, onboarding |
| CONTRACTOR | Report submission, own invoices |

## Key URLs

- `/dashboard` — Operations overview
- `/cfo` — Finance dashboard
- `/onboarding/new` — Invite a contractor
- `/invoices` — Invoice review with AI flags
- `/reports` — Weekly reports + AI chat
- `/broadcasts` — Org-wide announcements
