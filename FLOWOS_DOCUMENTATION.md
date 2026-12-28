# FlowOS — Complete Website Technical & Feature Documentation

**FlowOS** is an AI-powered client collaboration workspace built for freelancers and small agencies (**Providers**) and their **Clients**. It brings project tracking, Kanban task boards, real-time chat with file sharing, milestone visibility, deliverable approvals, and invoice status together in one place.

---

## 1. Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js `16.5.3` (App Router, Turbopack, React `19.3.1`, TypeScript) |
| **Styling** | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Google Fonts (`Instrument Serif` + `Space Grotesk`) |
| **Database & Auth** | Supabase Postgres, Supabase Auth (`@supabase/supabase-js`, `@supabase/ssr`), Row Level Security (RLS) |
| **Realtime & Storage** | Supabase Realtime (`postgres_changes` on `messages`), Supabase Storage (`chat-attachments`, `deliverables`) |
| **AI Integration** | Google Gemini (`@google/genai` `3.11.1`, model `gemini-2.5-flash`) via server-side Route Handlers only |
| **Drag & Drop** | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |
| **Validation & Icons** | `zod`, `lucide-react` |
| **Testing** | Node.js built-in test runner (`node --experimental-strip-types --test`) |

---

## 2. User Roles & Core Workflows

### Provider (`role = 'provider'`)
- **Dashboard (`/dashboard`):** Personalized time-of-day greeting, live project/client search, 4 KPI stat cards (*Active projects*, *Tasks due this week*, *Awaiting approval*, *Outstanding invoices*), active projects list with 5-segment progress bars and *"To do next"* task previews, actionable insight card, and recent activity feed.
- **Projects (`/projects`):** Searchable, filterable grid (`All`, `On track`, `At risk`, `Completed`) plus `+ New project` creation modal.
- **Project Workspace (`/projects/[id]`):**
  - Breadcrumb (`Projects › <Name>`), project status selector (`on_track`, `at_risk`, `completed`), and **Share with client** modal (email invite).
  - Tabbed left workspace:
    - **Tasks (Kanban):** 4-column drag-and-drop board (*To do*, *In progress*, *In review*, *Done*) with create/edit/delete task modal (title, description, assignee, due date, hour estimate) and **Brief to tasks** AI generator.
    - **Milestones:** Add checkpoints and update status (`pending`, `in_progress`, `completed`).
    - **Deliverables:** Upload files to private `deliverables` bucket and send for client approval; view client feedback and resubmit if changes were requested.
    - **Invoices:** Add project invoice records (`amount`, `due_date`, `pending`/`paid`) and toggle status.
  - Right panel: Dark **Project chat** card with real-time messaging, file attachments (up to 10 MB in `chat-attachments`), and **Summarize** AI chip.
- **Messages (`/messages`):** Cross-project inbox with search, thread switcher, live `ProjectChat`, and inline AI **Summarize**.
- **Clients (`/clients`):** Directory of active (`Joined`) and pending (`Invited`) clients across projects with search and quick navigation.
- **Invoices (`/invoices`):** Cross-project invoice tracker with total outstanding balance, invoice count, project/client breakdown, invoice creation modal, and one-click `Pending` ↔ `Paid` toggle.

### Client (`role = 'client'`)
- **Client Portal (`/portal` & `/portal/[id]`):**
  - Simplified, responsive read-only view (automatically opens the project if the client has 1 assigned project, or shows a project picker if multiple).
  - Displays overall task completion progress bar, milestones with status pills, **Needs your approval** deliverables card (inspect signed file + **Approve** or **Request changes** with required feedback), invoice status list, and live two-way **Project chat** with file sharing.
  - Clients cannot create/edit/delete tasks, milestones, or invoices (enforced both in UI and Postgres RLS).

---

## 3. Application Routes & API Endpoints

### Page Routes (`src/app/`)
| Route | Access | Purpose |
|---|---|---|
| `/` | Public / Redirect | Redirects signed-in users to `/dashboard` or `/portal`; shows landing page when signed out |
| `/login` | Public | Email & password sign in |
| `/signup` | Public | Account creation with `Provider` / `Client` role selector |
| `/dashboard` | Provider | Overview KPIs, active projects, insights, recent activity |
| `/projects` | Provider | Project directory, filters, and project creation |
| `/projects/[id]` | Provider | Kanban board, milestones, deliverables, invoices, chat, and AI tools |
| `/messages` | Provider | Multi-project real-time chat inbox |
| `/clients` | Provider | Client directory (`Joined` / `Invited`) |
| `/invoices` | Provider | Cross-project invoice tracker |
| `/portal` | Client | Auto-redirect to single project or project selector |
| `/portal/[id]` | Client | Read-only progress, milestones, approvals, invoices, and live chat |

### API Route Handlers (`src/app/api/`)
| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/projects` | `POST` | Create project and link existing client profile or save `invited_email` |
| `/api/projects/invite` | `POST` | Invite/assign a client to an existing owned project by email |
| `/api/tasks` | `POST` | Create single task or batch-create tasks (used by Kanban & AI tools) |
| `/api/tasks/[id]` | `PATCH`, `DELETE` | Update task fields, drag column status, or delete task |
| `/api/milestones` | `POST` | Create project milestone |
| `/api/milestones/[id]` | `PATCH`, `DELETE` | Update milestone status/title or delete |
| `/api/deliverables` | `POST` | Create deliverable for client approval |
| `/api/deliverables/[id]` | `PATCH`, `DELETE` | Client approval/feedback (`approved` / `changes_requested`), provider resubmit, or delete |
| `/api/invoices` | `POST` | Create invoice record |
| `/api/invoices/[id]` | `PATCH`, `DELETE` | Toggle `pending` / `paid` status or delete invoice |
| `/api/messages` | `POST` | Validate and insert message with optional attachment path/name |
| `/api/ai/brief-to-tasks` | `POST` | Generate editable task drafts from a pasted brief via Gemini |
| `/api/ai/summarize-chat` | `POST` | Summarize recent project chat into summary, decisions, and action items via Gemini |

---

## 4. Database Schema & Security (`supabase/migrations/`)

Defined in `supabase/migrations/0001_initial_schema.sql` and `supabase/migrations/0002_grants.sql`:

### Tables
1. `profiles(id, name, email, role, created_at)` — synced from `auth.users` via `handle_new_user()` trigger; `role` is `'provider'` or `'client'`.
2. `projects(id, name, owner_id, client_id, invited_email, status, due_date, created_at)` — `status` in `('on_track', 'at_risk', 'completed')`.
3. `milestones(id, project_id, title, status, created_at)` — `status` in `('pending', 'in_progress', 'completed')`.
4. `tasks(id, project_id, title, description, status, assignee_id, due_date, estimate_hours, position, created_at)` — `status` in `('todo', 'in_progress', 'in_review', 'done')`.
5. `messages(id, project_id, sender_id, body, file_url, file_name, created_at)` — added to `supabase_realtime` publication.
6. `deliverables(id, project_id, title, file_url, status, feedback, created_at)` — `status` in `('pending', 'approved', 'changes_requested')`.
7. `invoices(id, project_id, amount, due_date, status, created_at)` — `status` in `('pending', 'paid')`.

### Triggers, RLS & Storage
- **Auto-Invite Linking (`handle_new_user`):** When a `client` signs up, any project with a matching `lower(invited_email)` and `client_id IS NULL` is automatically linked to the new user.
- **Row Level Security:** Enabled on all 7 tables using `SECURITY DEFINER` helpers (`is_provider()`, `is_project_owner()`, `is_project_client()`, `is_project_member()`). Providers access only their own projects; clients have read-only access to assigned projects, tasks, milestones, and invoices, and can post messages or submit deliverable reviews.
- **Deliverable Guard Trigger (`enforce_client_deliverable_update`):** Restricts client `UPDATE`s on `deliverables` strictly to `status` (`'approved'` or `'changes_requested'`) and `feedback`.
- **Private Storage Buckets:** `chat-attachments` and `deliverables`, path-scoped by `<project_id>/...` so only project members can access files via short-lived signed URLs.

---

## 5. AI Architecture (`src/lib/ai/`)

- **Prompts (`src/lib/ai/prompts.ts`):** `buildBriefToTasksPrompt()` and `buildChatSummarizerPrompt()`.
- **Validation (`src/lib/ai/schemas.ts`):**
  - `briefToTasksOutputSchema`: `[{ title, description, estimate_hours }]` (1–20 tasks)
  - `chatSummaryOutputSchema`: `{ summary, decisions[], action_items[] }`
- **Client (`src/lib/ai/client.ts`):** Calls Google Gemini (`gemini-2.5-flash`) server-side with `GEMINI_API_KEY` and `responseMimeType: "application/json"`, validates with Zod, retries automatically once on JSON/schema error, and returns friendly errors if unconfigured or invalid. Users always review and edit AI drafts before saving tasks to the database.

---

## 6. UI / UX Design System

- **Palette (`src/app/globals.css`):**
  - Background: `#f4f1ea` (warm off-white)
  - Card surface: `#fffdf8`
  - Muted surface: `#ece8dd`
  - Primary ink: `#1a1a18` | Muted text: `#5e5a52`
  - Borders: `#e0dbcf` (cards/dividers) and `#d9d4c7` (pills/inputs)
  - Accent blue: `#2b50ff` (white text on it) | Light blue dot: `#7b97ff`
- **Typography (`src/app/layout.tsx`):**
  - Headings: `Instrument Serif` (400 normal & italic)
  - Body/UI: `Space Grotesk` (400, 500, 700)
- **Layout & Shape:**
  - Centered `1200px` max-width container with top pill navigation (`ProviderTopNav` / `ClientTopBar`).
  - `20px` card radius, `14px` task card radius, `22px` Kanban column radius, `999px` pill buttons/inputs/tabs.
  - Visual hierarchy via solid color blocks (accent blue KPI, solid black KPI/insight/chat cards, plain warm cards).

---

## 7. Performance & Routing Architecture

- **Next.js 16 Proxy (`src/proxy.ts`):** Excludes `/api/*` and static assets, uses `supabase.auth.getClaims()` for fast JWT verification, reads role from `user_metadata` (avoiding extra `profiles` queries), refreshes auth cookies, and enforces `/dashboard` vs `/portal` redirects.
- **Per-Request Deduplication (`src/lib/supabase/auth.ts`):** `getCurrentProfile()` is wrapped in React `cache()` so layouts and pages share a single auth/profile lookup per request.
- **Lean Queries & Streaming (`src/lib/data/provider.ts` & `loading.tsx`):** Slim column selections per page plus instant skeleton `loading.tsx` boundaries for `(provider)`, `projects/[id]`, and `portal`.

---

## 8. Folder Structure

```text
d:\FLowOS\
├── .env.example
├── .env.local                  # Local secrets (gitignored)
├── package.json
├── tsconfig.json
├── next.config.ts
├── README.md
├── FLOWOS_DOCUMENTATION.md
├── supabase\
│   ├── migrations\
│   │   ├── 0001_initial_schema.sql
│   │   └── 0002_grants.sql
│   └── seed.mjs
├── tests\
│   └── flowos.test.ts
└── src\
    ├── proxy.ts
    ├── app\
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── (auth)\{layout.tsx, login\page.tsx, signup\page.tsx}
    │   ├── (provider)\{layout.tsx, loading.tsx, dashboard\page.tsx, projects\page.tsx, projects\[id]\{page.tsx, loading.tsx}, messages\page.tsx, clients\page.tsx, invoices\page.tsx}
    │   ├── portal\{layout.tsx, loading.tsx, page.tsx, [id]\page.tsx}
    │   └── api\{projects\..., tasks\..., milestones\..., deliverables\..., invoices\..., messages\..., ai\...}
    ├── components\
    │   ├── auth\{LoginForm.tsx, SignupForm.tsx}
    │   ├── clients\ClientsListClient.tsx
    │   ├── dashboard\DashboardClient.tsx
    │   ├── invoices\InvoicesTrackerClient.tsx
    │   ├── layout\{ClientShell.tsx, ClientTopBar.tsx, Logo.tsx, ProviderShell.tsx, ProviderTopNav.tsx}
    │   ├── messages\MessagesInboxClient.tsx
    │   ├── portal\DeliverableApprovalCard.tsx
    │   ├── projects\{BriefToTasksModal.tsx, DeliverablesSection.tsx, InvoicesSection.tsx, KanbanBoard.tsx, KanbanColumn.tsx, MilestonesSection.tsx, NewProjectModal.tsx, ProjectChat.tsx, ProjectDetailWorkspace.tsx, ProjectHeaderActions.tsx, ProjectsListClient.tsx, ProjectWorkspaceTabs.tsx, ShareClientModal.tsx, TaskCard.tsx, TaskModal.tsx}
    │   └── ui\{Badge.tsx, Button.tsx, Card.tsx, EmptyState.tsx, Input.tsx, Modal.tsx, ProgressBar.tsx}
    └── lib\
        ├── ai\{client.ts, prompts.ts, schemas.ts}
        ├── data\provider.ts
        ├── supabase\{admin.ts, auth.ts, client.ts, env.ts, server.ts}
        ├── types\database.ts
        ├── utils\format.ts
        └── validations\schemas.ts
```

---

## 9. Environment Variables & Commands

### `.env.local`
- `NEXT_PUBLIC_SUPABASE_URL` — Project origin URL (`https://<ref>.supabase.co`, normalized automatically if `/rest/v1/` is appended)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only service role key
- `GEMINI_API_KEY` — Server-only Google Gemini API key

### Scripts (`package.json`)
- `npm run dev` — Start development server
- `npm run build` — TypeScript check + production build
- `npm run start` — Serve production build (recommended for fastest presentation speed)
- `npm run lint` — Run ESLint
- `npm test` — Run 8 unit tests in `tests/flowos.test.ts`
- `npm run seed` — Seed demo provider (`provider@flowos.demo` / `DemoPass123!`), demo client (`client@flowos.demo` / `DemoPass123!`), and 2 projects
