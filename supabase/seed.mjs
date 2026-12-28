import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(
      "Missing .env.local. Copy .env.example to .env.local and fill in your Supabase keys first."
    );
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function daysFromToday(offsetDays) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

async function ensureDemoUser(supabase, { email, password, name, role }) {
  const { data: listed, error: listErr } = await supabase.auth.admin.listUsers({
    perPage: 200,
  });
  if (listErr) throw listErr;

  const existing = listed.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  let userId;
  if (existing) {
    userId = existing.id;
  } else {
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, role },
      });
    if (createErr) throw createErr;
    userId = created.user.id;
  }

  await supabase.from("profiles").upsert({
    id: userId,
    name,
    email: email.toLowerCase(),
    role,
  });

  return userId;
}

async function main() {
  loadEnvLocal();

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!rawUrl || !serviceRoleKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local."
    );
  }

  const supabaseUrl = new URL(rawUrl).origin;
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const providerId = await ensureDemoUser(supabase, {
    email: "provider@flowos.demo",
    password: "DemoPass123!",
    name: "Alex Rivera",
    role: "provider",
  });

  const clientId = await ensureDemoUser(supabase, {
    email: "client@flowos.demo",
    password: "DemoPass123!",
    name: "Maya Lin",
    role: "client",
  });

  const demoProjects = [
    {
      name: "Northstar Brand & Web Redesign",
      status: "on_track",
      due_date: daysFromToday(14),
      milestones: [
        { title: "Brand discovery & moodboard", status: "completed" },
        { title: "Homepage & pricing wireframes", status: "in_progress" },
        { title: "Final Next.js launch", status: "pending" },
      ],
      tasks: [
        {
          title: "Audit existing brand assets",
          description: "Review logos, typography, and color guidelines.",
          status: "done",
          estimate_hours: 3,
          due_date: daysFromToday(-2),
        },
        {
          title: "Finalize hero messaging & CTA",
          description: "Align copy with Q1 positioning doc.",
          status: "in_review",
          estimate_hours: 2.5,
          due_date: daysFromToday(2),
        },
        {
          title: "Build responsive pricing grid",
          description: "Implement mobile and desktop breakpoints.",
          status: "in_progress",
          estimate_hours: 5,
          due_date: daysFromToday(4),
        },
        {
          title: "Set up analytics & launch checklist",
          description: "Verify metadata, redirects, and accessibility checks.",
          status: "todo",
          estimate_hours: 2,
          due_date: daysFromToday(10),
        },
      ],
      deliverables: [
        {
          title: "Homepage Wireframe v2",
          status: "pending",
          feedback: null,
        },
      ],
      invoices: [
        { amount: 1800, due_date: daysFromToday(-5), status: "paid" },
        { amount: 1800, due_date: daysFromToday(7), status: "pending" },
      ],
      messages: [
        {
          sender_id: providerId,
          body: "Hi Maya! I uploaded the Homepage Wireframe v2 for your review in the Deliverables section.",
        },
        {
          sender_id: clientId,
          body: "Thanks Alex! Looking through it today. Can we make sure the pricing comparison table works nicely on mobile?",
        },
        {
          sender_id: providerId,
          body: "Definitely — we are building the responsive mobile layout this week and will share a preview by Friday.",
        },
      ],
    },
    {
      name: "Q1 Product Launch Microsite",
      status: "at_risk",
      due_date: daysFromToday(6),
      milestones: [
        { title: "Copywriting & launch narrative", status: "completed" },
        { title: "Interactive demo section", status: "in_progress" },
      ],
      tasks: [
        {
          title: "Draft launch announcement hero",
          description: "Write headline and subheadline variants.",
          status: "done",
          estimate_hours: 2,
          due_date: daysFromToday(-1),
        },
        {
          title: "Embed product walkthrough video",
          description: "Add poster image and lazy-loaded player.",
          status: "in_progress",
          estimate_hours: 3,
          due_date: daysFromToday(3),
        },
        {
          title: "QA waitlist signup form",
          description: "Test form validation and confirmation email.",
          status: "todo",
          estimate_hours: 2,
          due_date: daysFromToday(5),
        },
      ],
      deliverables: [
        {
          title: "Launch Hero Copy & Taglines",
          status: "approved",
          feedback: null,
        },
      ],
      invoices: [
        { amount: 1200, due_date: daysFromToday(5), status: "pending" },
      ],
      messages: [
        {
          sender_id: clientId,
          body: "Approved the hero copy! Let us prioritize the waitlist form QA before Monday.",
        },
      ],
    },
  ];

  for (const spec of demoProjects) {
    const { data: existingProject } = await supabase
      .from("projects")
      .select("id")
      .eq("owner_id", providerId)
      .eq("name", spec.name)
      .maybeSingle();

    if (existingProject) {
      console.log(`Skipping existing demo project: ${spec.name}`);
      continue;
    }

    const { data: project, error: projErr } = await supabase
      .from("projects")
      .insert({
        name: spec.name,
        owner_id: providerId,
        client_id: clientId,
        invited_email: "client@flowos.demo",
        status: spec.status,
        due_date: spec.due_date,
      })
      .select()
      .single();

    if (projErr) throw projErr;

    await Promise.all([
      supabase.from("milestones").insert(
        spec.milestones.map((m) => ({ ...m, project_id: project.id }))
      ),
      supabase.from("tasks").insert(
        spec.tasks.map((t, index) => ({
          ...t,
          project_id: project.id,
          assignee_id: providerId,
          position: index,
        }))
      ),
      supabase.from("deliverables").insert(
        spec.deliverables.map((d) => ({ ...d, project_id: project.id }))
      ),
      supabase.from("invoices").insert(
        spec.invoices.map((inv) => ({ ...inv, project_id: project.id }))
      ),
      supabase.from("messages").insert(
        spec.messages.map((m) => ({ ...m, project_id: project.id }))
      ),
    ]);

    console.log(`Seeded project: ${spec.name}`);
  }

  console.log("\nDemo accounts ready:");
  console.log("  Provider: provider@flowos.demo / DemoPass123!");
  console.log("  Client:   client@flowos.demo   / DemoPass123!");
}

main().catch((err) => {
  console.error("Seed failed:", err.message || err);
  process.exit(1);
});
