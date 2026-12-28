/**
 * AI Prompt builders for FlowOS MVP (one function per AI feature).
 */

export function buildBriefToTasksPrompt(
  brief: string,
  projectName?: string
): string {
  return [
    "You are a senior project manager helping a freelancer or small agency break down a client brief into actionable Kanban tasks.",
    projectName ? `Project name: "${projectName}"` : "",
    "",
    "Return ONLY valid JSON — an array of objects matching this exact schema (no markdown fences, no commentary):",
    '[{"title": string, "description": string, "estimate_hours": number}]',
    "",
    "Rules:",
    "- Generate between 3 and 10 clear, concrete tasks covering the brief end-to-end.",
    "- Keep each title concise (under 70 characters) and action-oriented.",
    "- Keep description to 1-2 helpful sentences explaining scope or deliverable criteria.",
    "- estimate_hours must be a positive number (e.g. 1.5, 4, 8).",
    "",
    "Client brief:",
    brief.trim(),
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildChatSummarizerPrompt(
  transcript: string,
  projectName?: string
): string {
  return [
    "You are an AI workspace assistant summarizing a project chat thread between a service provider and their client.",
    projectName ? `Project name: "${projectName}"` : "",
    "",
    "Return ONLY valid JSON matching this exact schema (no markdown fences, no commentary):",
    '{"summary": string, "decisions": string[], "action_items": string[]}',
    "",
    "Rules:",
    "- summary: 2-3 clear sentences capturing the current state and main topics.",
    "- decisions: concrete agreements or approvals made in the chat (empty array if none).",
    "- action_items: concrete next steps that can become tasks (concise imperative phrases).",
    "",
    "Recent chat transcript:",
    transcript.trim(),
  ]
    .filter(Boolean)
    .join("\n");
}
