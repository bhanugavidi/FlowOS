import type { SupabaseClient } from "@supabase/supabase-js";

interface LogActivityInput {
  supabase: SupabaseClient;
  projectId: string;
  actorId: string | null;
  entityType: string;
  entityId?: string | null;
  action: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

/**
 * Best-effort project activity logger (never blocks primary action if activity_logs migration hasn't run yet).
 */
export async function logProjectActivity({
  supabase,
  projectId,
  actorId,
  entityType,
  entityId = null,
  action,
  summary,
  metadata = {},
}: LogActivityInput): Promise<void> {
  try {
    await supabase.from("activity_logs").insert({
      project_id: projectId,
      actor_id: actorId,
      entity_type: entityType,
      entity_id: entityId,
      action,
      summary,
      metadata,
    });
  } catch {
    // Non-blocking audit log
  }
}
