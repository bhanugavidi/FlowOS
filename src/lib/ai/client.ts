import { GoogleGenAI } from "@google/genai";
import type { ZodType } from "zod";

const DEFAULT_MODEL = "gemini-2.5-flash";

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key.includes("your-gemini-api-key")) {
    return null;
  }
  return key;
}

/**
 * Strips accidental markdown code fences around JSON responses before parsing.
 */
function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * Calls Gemini to produce strict JSON validated against a Zod schema.
 * Automatically retries once if JSON parsing or schema validation fails.
 */
export async function generateValidatedJson<T>(
  prompt: string,
  schema: ZodType<T>
): Promise<{ data?: T; error?: string; status: number }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      error:
        "GEMINI_API_KEY is not configured yet. Add your Gemini API key to .env.local and restart the server.",
      status: 503,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError = "AI returned an invalid response.";

  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptPrompt =
      attempt === 0
        ? prompt
        : `${prompt}\n\nIMPORTANT: Your previous response could not be parsed as valid JSON (${lastError}). Output strictly valid JSON only.`;

    try {
      const response = await ai.models.generateContent({
        model: DEFAULT_MODEL,
        contents: attemptPrompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        lastError = "Empty response from Gemini.";
        continue;
      }

      const parsedJson = JSON.parse(extractJsonText(rawText));
      const validated = schema.safeParse(parsedJson);

      if (validated.success) {
        return { data: validated.data, status: 200 };
      }

      lastError = validated.error.issues[0]?.message || "Schema mismatch.";
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : "Failed to call Gemini API.";
    }
  }

  return {
    error: `Could not generate structured output right now (${lastError}). Please try again.`,
    status: 502,
  };
}
