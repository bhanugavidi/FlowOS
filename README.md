# FlowOS — AI-Powered Client Collaboration Workspace

FlowOS unifies projects, Kanban tasks, real-time project chat with file attachments, deliverable approvals, and invoice tracking in one calm workspace for freelancers/small agencies (**providers**) and their **clients**.

---

## Features (MVP)

1. **Auth & Role-Based Routing (`provider` / `client`)**
   - Email/password signup and login backed by Supabase Auth & Postgres RLS.
   - Providers invite clients to projects by email (`Share with client`); if the client signs up later with that email, a Postgres trigger links them automatically.
2. **Provider Dashboard & Projects**
   - KPI summary cards (*Active projects*, *Tasks due this week*, *Awaiting client approval*, *Outstanding invoices*), searchable active projects list with progress bars, workspace AI insights, and recent activity feed.
3. **Tasks & 4-Column Kanban Board**
   - Columns: **To do**, **In progress**, **In review**, **Done** using `@dnd-kit` drag-and-drop, assignees, due dates, and hour estimates.
4. **Real-Time Project Chat & File Uploads**
   - `312px` live chat thread powered by Supabase Realtime (`postgres_changes`) with private Storage attachments (`chat-attachments` bucket) and signed download links.
5. **Responsive Client Portal & Deliverable Approvals**
   - Simplified read-only portal (`/portal/[id]`) for clients showing overall progress, milestones, deliverables with **Approve** / **Request changes** (+ feedback), invoice status, and real-time chat.
6. **Invoice Tracker**
   - Project-level and cross-project (`/invoices`) invoice records with `Pending` / `Paid` tracking.
7. **2 AI Features (Server-Side Google Gemini via `@google/genai`)**
   - **Brief to tasks:** Paste a client brief, generate structured task drafts (`title`, `description`, `estimate_hours`), review/edit them, and batch-create them on the Kanban board.
   - **Chat summarizer:** Click **Summarize** in the project chat to generate a summary, decisions list, and editable action items with one-click **Create tasks**.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- **Backend:** Supabase (Postgres, Auth, Realtime, Storage, Row Level Security)
- **AI:** Google Gemini (`@google/genai`, server-side Route Handlers only)
- **UI & Validation:** `@dnd-kit/core`, `@dnd-kit/sortable`, `zod`, `lucide-react`

---

## Local Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` in the project root:
```bash
cp .env.example .env.local
```
Fill in:
- `NEXT_PUBLIC_SUPABASE_URL` (your Project URL, e.g. `https://<project-ref>.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon / public key)
- `SUPABASE_SERVICE_ROLE_KEY` (service_role key — server-only)
- `GEMINI_API_KEY` (Google AI Studio Gemini API key — server-only)

### 3. Run Supabase SQL migrations
In **Supabase Dashboard → SQL Editor → + New query**, run in order:
1. `supabase/migrations/0001_initial_schema.sql`
2. *(Only if needed on existing setups)* `supabase/migrations/0002_grants.sql`

> **Tip for testing:** In **Supabase Dashboard → Authentication → Providers → Email**, turn **Confirm email** OFF so test accounts can sign in immediately.

### 4. Seed demo data (optional)
Seeds 1 provider (`provider@flowos.demo` / `DemoPass123!`), 1 client (`client@flowos.demo` / `DemoPass123!`), and 2 realistic projects:
```bash
npm run seed
```

### 5. Run the app
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Verification Commands

- **Unit tests:** `npm test`
- **Lint:** `npm run lint`
- **Production build:** `npm run build`
