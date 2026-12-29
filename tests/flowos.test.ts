import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  briefToTasksOutputSchema,
  chatSummaryOutputSchema,
} from "../src/lib/ai/schemas.ts";
import {
  buildBriefToTasksPrompt,
  buildChatSummarizerPrompt,
} from "../src/lib/ai/prompts.ts";
import {
  createProjectSchema,
  deliverableReviewSchema,
  invoiceSchema,
  loginSchema,
  messageSchema,
  signupSchema,
  taskAttachmentSchema,
  taskCommentSchema,
  taskDependencySchema,
  taskSchema,
} from "../src/lib/validations/schemas.ts";
import { normalizeSupabaseUrl } from "../src/lib/supabase/env.ts";

describe("AI prompt builders", () => {
  it("includes project name and brief in Brief-to-Tasks prompt", () => {
    const prompt = buildBriefToTasksPrompt(
      "Build a landing page with signup form.",
      "Northstar Redesign"
    );
    assert.match(prompt, /Northstar Redesign/);
    assert.match(prompt, /Build a landing page with signup form\./);
    assert.match(prompt, /estimate_hours/);
  });

  it("includes transcript and JSON keys in Chat Summarizer prompt", () => {
    const prompt = buildChatSummarizerPrompt(
      "Maya: Let's ship Friday.",
      "Launch Site"
    );
    assert.match(prompt, /Launch Site/);
    assert.match(prompt, /Maya: Let's ship Friday\./);
    assert.match(prompt, /action_items/);
  });
});

describe("AI Zod output schemas", () => {
  it("validates a valid Brief-to-Tasks JSON array", () => {
    const result = briefToTasksOutputSchema.safeParse([
      {
        title: "Design hero section",
        description: "Create responsive above-the-fold layout.",
        estimate_hours: 4,
      },
    ]);
    assert.equal(result.success, true);
  });

  it("rejects empty Brief-to-Tasks arrays", () => {
    const result = briefToTasksOutputSchema.safeParse([]);
    assert.equal(result.success, false);
  });

  it("validates Chat Summarizer JSON structure", () => {
    const result = chatSummaryOutputSchema.safeParse({
      summary: "The team agreed on Friday launch scope.",
      decisions: ["Use Inter font across portal"],
      action_items: ["Update pricing table mobile view"],
    });
    assert.equal(result.success, true);
  });
});

describe("Server validation schemas", () => {
  it("validates login and signup payloads", () => {
    assert.equal(
      loginSchema.safeParse({
        email: "alex@example.com",
        password: "password123",
      }).success,
      true
    );
    assert.equal(
      signupSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        role: "provider",
      }).success,
      true
    );
    assert.equal(
      signupSchema.safeParse({
        name: "Alex",
        email: "alex@example.com",
        password: "password123",
        role: "admin",
      }).success,
      false
    );
  });

  it("validates project, task, deliverable review, and invoice schemas", () => {
    const uuid = "11111111-1111-4111-8111-111111111111";
    assert.equal(
      createProjectSchema.safeParse({
        name: "Brand Refresh",
        clientEmail: "",
        status: "on_track",
      }).success,
      true
    );
    assert.equal(
      taskSchema.safeParse({
        project_id: uuid,
        title: "Build navbar",
        status: "todo",
        priority: "high",
        start_date: "2026-12-18",
        due_date: "2026-12-22",
        estimate_hours: 3,
      }).success,
      true
    );
    assert.equal(
      taskCommentSchema.safeParse({ body: "Looks great!" }).success,
      true
    );
    assert.equal(
      taskCommentSchema.safeParse({ body: "   " }).success,
      false
    );
    assert.equal(
      taskDependencySchema.safeParse({ depends_on_task_id: uuid }).success,
      true
    );
    assert.equal(
      taskAttachmentSchema.safeParse({
        file_path: `${uuid}/spec.pdf`,
        file_name: "spec.pdf",
      }).success,
      true
    );
    assert.equal(
      deliverableReviewSchema.safeParse({
        status: "approved",
      }).success,
      true
    );
    assert.equal(
      invoiceSchema.safeParse({
        project_id: uuid,
        amount: 1500,
        status: "pending",
      }).success,
      true
    );
    assert.equal(
      invoiceSchema.safeParse({
        project_id: uuid,
        amount: -10,
        status: "pending",
      }).success,
      false
    );
    assert.equal(
      messageSchema.safeParse({
        project_id: uuid,
        body: "Hello team!",
      }).success,
      true
    );
    assert.equal(
      messageSchema.safeParse({
        project_id: "not-a-uuid",
        body: "Hello team!",
      }).success,
      false
    );
  });
});

describe("Supabase URL normalization", () => {
  it("strips accidental /rest/v1/ path suffix", () => {
    assert.equal(
      normalizeSupabaseUrl("https://abc123.supabase.co/rest/v1/"),
      "https://abc123.supabase.co"
    );
    assert.equal(
      normalizeSupabaseUrl("https://abc123.supabase.co"),
      "https://abc123.supabase.co"
    );
  });
});
