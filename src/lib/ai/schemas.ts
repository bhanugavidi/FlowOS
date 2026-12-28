import { z } from "zod";

export const briefTaskItemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000),
  estimate_hours: z.coerce.number().min(0.25).max(500),
});

export const briefToTasksOutputSchema = z
  .array(briefTaskItemSchema)
  .min(1, "AI returned an empty task list.")
  .max(20);

export const chatSummaryOutputSchema = z.object({
  summary: z.string().trim().min(1),
  decisions: z.array(z.string().trim().min(1)).max(15),
  action_items: z.array(z.string().trim().min(1)).max(15),
});

export type BriefTaskItem = z.infer<typeof briefTaskItemSchema>;
export type ChatSummaryOutput = z.infer<typeof chatSummaryOutputSchema>;
