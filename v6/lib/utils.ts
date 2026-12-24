import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function stripCodeFences(text: string): string {
  // Defensive: models sometimes wrap JSON in ```json ... ``` fences.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) return fence[1].trim();
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) return text.slice(first, last + 1);
  return text.trim();
}

/**
 * Best-effort JSON parse of a model response. Strips fences / surrounding prose,
 * then retries after repairing common breakage (trailing commas). Throws only
 * when there's no parseable object at all.
 */
export function parseLooseJson(text: string): unknown {
  const candidate = stripCodeFences(text);
  const attempts = [
    candidate,
    candidate.replace(/,\s*([}\]])/g, "$1"), // drop trailing commas before } or ]
  ];
  for (const a of attempts) {
    try {
      return JSON.parse(a);
    } catch {
      /* try the next repair */
    }
  }
  throw new SyntaxError("No parseable JSON object in model output.");
}
