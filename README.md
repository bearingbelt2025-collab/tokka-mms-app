# TOKKA MMS — Maintenance Management System

A mobile-first maintenance management system for Tokka's nail & wire manufacturing plant. Built with Next.js 14, Supabase, and Tailwind CSS.

## Features

- **Machine Registry** — Track all machines with status (running/maintenance due/breakdown), location, photos, and specs
- **Work Orders** — Quick-create in <30 seconds on phone: pick machine, issue type, priority, snap photo
- **Preventive Maintenance** — Recurring schedules per machine with auto-overdue detection
- **Dashboard** — Single-screen view of all key metrics: machine status grid, open WOs, overdue PM, downtime hours
- **Downtime Tracking** — Log when machines go down, live duration counter, automatic status updates
- **Role-Based Access** — Admin (full access) and Technician (assigned work orders, status updates)
- **Real-time Updates** — Live dashboard via Supabase Realtime subscriptions

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Supabase (Postgres, Auth, Realtime, Storage)
- **Deployment**: Vercel

---

## Setup Guide

### 1. Create a Supabase Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and create a new project
2. Note your **Project URL** and **Anon Key** from: Settings → API

### 2. Run the Database Migration

1. In your Supabase dashboard, go to **SQL Editor** → **New Query**
2. Copy and paste the contents of `supabase/migration.sql`
3. Click **Run** — this creates all tables, indexes, RLS policies, triggers, and enables Realtime

### 3. Create the Storage Bucket

1. In Supabase dashboard, go to **Storage**
2. Click **New Bucket**
3. Name: `photos`, set **Public** to ON
4. Add policies:
   - **INSERT**: Authenticated users can upload → Policy: `(bucket_id = 'photos')`
   - **SELECT**: Anyone can view → Policy: `(bucket_id = 'photos')`

### 4. Create Test Users in Supabase Auth

Go to **Authentication** → **Users** → **Add User** and create these accounts:

| Email | Password | Name (add to metadata) | Role (add to metadata) |
|-------|----------|------------------------|----------------------|
| roni@tokka.co.id | tokka123 | Roni Ang | admin |
| budi@tokka.co.id | tokka123 | Budi Santoso | technician |
| ahmad@tokka.co.id | tokka123 | Ahmad Wijaya | technician |
| siti@tokka.co.id | tokka123 | Siti Rahayu | technician |

**Important**: When creating each user, expand "User Metadata" and add:
```json
{
  "name": "Roni Ang",
  "role": "admin"
}
```
(Replace name/role for each user.)

The `handle_new_user` trigger will automatically create a profile row in the `profiles` table.

### 5. Seed Demo Data

After creating all 4 users:

1. Go to **SQL Editor** → **New Query**
2. Open `supabase/seed.sql`
3. Replace the placeholder UUIDs with the real user IDs from your **Auth → Users** table:
   - Replace all `00000000-0000-0000-0000-000000000001` with Roni's UUID
   - Replace all `00000000-0000-0000-0000-000000000002` with Budi's UUID
   - Replace all `00000000-0000-0000-0000-000000000003` with Ahmad's UUID
   - Replace all `00000000-0000-0000-0000-000000000004` with Siti's UUID
4. Click **Run**

### 6. Enable Realtime

Go to **Database** → **Replication** and ensure these tables have Realtime enabled:
- `machines`
- `work_orders`
- `downtime_logs`
- `pm_schedules`

(The migration SQL does this automatically, but verify here.)

### 7. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 8. Install and Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — login with any of the test accounts above.

---

## Deploy to Vercel

### Option A: CLI (fastest)

```bash
npm install -g vercel
vercel login
vercel --prod
```

When prompted, add environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Option B: Git Integration

1. Push to GitHub
2. Go to [vercel.com/new](https://vercel.com/new), import the repo
3. Add environment variables in Vercel project settings
4. Deploy

---

## Project Structure

```
tokka-mms/
├── supabase/
│   ├── migration.sql          # Full database schema + RLS + triggers
│   └── seed.sql               # Demo data (5 machines, 10 WOs, 7 PM, 4 downtimes)
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout (fonts, AuthProvider, Toaster)
│   │   ├── login/page.tsx     # Login page
│   │   └── (dashboard)/
│   │       ├── layout.tsx     # Sidebar + top bar layout
│   │       ├── page.tsx       # Dashboard (KPIs, machine grid, recent WOs)
│   │       ├── machines/      # Machine registry
│   │       ├── work-orders/   # Work order management
│   │       ├── pm-schedule/   # Preventive maintenance
│   │       └── downtime/      # Downtime tracking
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   ├── kpi-card.tsx       # Dashboard KPI card
│   │   ├── machine-card.tsx   # Machine status card
│   │   ├── status-badge.tsx   # Machine status badge
│   │   ├── priority-badge.tsx # WO priority badge
│   │   ├── wo-status-badge.tsx# WO status badge
│   │   ├── page-header.tsx    # Page title + action
│   │   ├── loading-skeleton.tsx
│   │   └── empty-state.tsx
│   ├── contexts/
│   │   └── auth-context.tsx   # Auth provider + useAuth() hook
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts      # Browser-side Supabase client
│   │   │   ├── server.ts      # Server-side Supabase client
│   │   │   ├── middleware.ts   # Auth token refresh
│   │   │   └── mutations.ts   # Type-safe mutation helper
│   │   ├── constants.ts       # App-wide enums + color maps
│   │   └── utils.ts           # shadcn utility (cn)
│   ├── types/
│   │   └── database.ts        # Full Supabase database types
│   ├── hooks/
│   │   └── use-toast.ts       # Toast hook (shadcn)
│   └── middleware.ts           # Next.js middleware (auth guard)
└── .env.local.example
```

---

## Roles & Permissions

| Feature | Admin | Technician |
|---------|-------|------------|
| View dashboard | ✅ | ✅ |
| View machines | ✅ | ✅ |
| Add/edit machines | ✅ | ❌ |
| Create work orders | ✅ | ✅ |
| View all work orders | ✅ | ✅ |
| Assign technicians | ✅ | ❌ |
| Update WO status | ✅ | ✅ (own/assigned) |
| Create PM schedules | ✅ | ❌ |
| Mark PM complete | ✅ | ✅ |
| Log downtime | ✅ | ✅ |
| End downtime | ✅ | ✅ (own logs) |

---

## Design

- **Theme**: Dark industrial — deep charcoal background, steel-gray cards, amber accents
- **Typography**: JetBrains Mono (headers, data), DM Sans (body text)
- **Mobile-first**: Cards over tables, large tap targets, camera capture for photos
- **Status colors**: Green (running), Amber (maintenance due), Red (breakdown)
- **Priority colors**: Slate (low), Blue (medium), Amber (high), Red (critical)
