import Anthropic from "@anthropic-ai/sdk";
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import { parseLooseJson } from "./utils";
import type { CampaignInput, GeneratorConfig } from "./generators/types";

export const MODEL = "claude-sonnet-5";

export type EngineMode = "api" | "claude-code" | "demo";

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!_client) _client = new Anthropic();
  return _client;
}

export class GenerationError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

/* ── engine selection ─────────────────────────────────────────────
   "api"         → Anthropic API via ANTHROPIC_API_KEY (production)
   "claude-code" → local Claude Code CLI (`claude -p`), free, no key
   Auto: API if a key is set, else the CLI if it's on PATH.
   Override with GENERATION_MODE=api|claude-code.
   ------------------------------------------------------------------ */

let _cliAvailable: boolean | null = null;
function claudeCliAvailable(): boolean {
  if (_cliAvailable === null) {
    _cliAvailable = (process.env.PATH || "").split(path.delimiter).some((dir) => {
      try {
        fs.accessSync(path.join(dir, "claude"), fs.constants.X_OK);
        return true;
      } catch {
        return false;
      }
    });
  }
  return _cliAvailable;
}

export function generationMode(): EngineMode {
  const forced = (process.env.GENERATION_MODE || "auto").toLowerCase();
  if (forced === "api") return "api";
  if (forced === "claude-code") return "claude-code";
  if (forced === "demo") return "demo";
  if (process.env.ANTHROPIC_API_KEY) return "api";
  if (claudeCliAvailable()) return "claude-code";
  return "demo"; // no AI connected → serve static sample data
}

/* ── engine 1: Anthropic API ──────────────────────────────────── */

type ModelReply = { text: string; inputTokens: number; outputTokens: number };

async function callViaApi(system: string, prompt: string): Promise<ModelReply> {
  // Streamed so long generations never hit HTTP timeouts; 16K output headroom
  // (the upgraded campaign prompt regularly writes past the old 8K cap).
  const stream = client().messages.stream({
    model: MODEL,
    max_tokens: 16000,
    system,
    messages: [{ role: "user", content: prompt }],
  });
  const res = await stream.finalMessage();
  if (res.stop_reason === "max_tokens") throw new GenerationError("Generation was cut off. Try again.");
  const block = res.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new GenerationError("The model returned no text.");
  return { text: block.text, inputTokens: res.usage?.input_tokens ?? 0, outputTokens: res.usage?.output_tokens ?? 0 };
}

/* ── engine 2: local Claude Code CLI ──────────────────────────── */

function callViaClaudeCode(system: string, prompt: string): Promise<ModelReply> {
  const full = `${system}\n\n${prompt}`;
  const args = ["-p", full, "--output-format", "json"];
  if (process.env.CLAUDE_CODE_MODEL) args.push("--model", process.env.CLAUDE_CODE_MODEL);

  return new Promise((resolve, reject) => {
    execFile("claude", args, { timeout: 240_000, maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT")
          return reject(new GenerationError("Claude Code CLI (`claude`) not found on PATH. Install it or set ANTHROPIC_API_KEY.", 500));
        if ((err as { killed?: boolean }).killed)
          return reject(new GenerationError("Local Claude Code generation timed out. Try again.", 504));
        return reject(new GenerationError(`Local Claude Code failed. ${(stderr || err.message).slice(0, 240)}`, 502));
      }
      try {
        // `--output-format json` wraps the answer as { result: "<text>", usage: {...} }
        const envelope = JSON.parse(stdout);
        const u = envelope.usage || {};
        resolve({
          text: typeof envelope.result === "string" ? envelope.result : stdout,
          inputTokens: Number(u.input_tokens) || 0,
          outputTokens: Number(u.output_tokens) || 0,
        });
      } catch {
        resolve({ text: stdout, inputTokens: 0, outputTokens: 0 });
      }
    });
  });
}

/* ── unified call ─────────────────────────────────────────────── */

async function callModel(system: string, prompt: string): Promise<ModelReply> {
  const sys = `${system}\n\nRespond with ONLY a single valid JSON object. No markdown fences, no prose before or after.`;
  const mode = generationMode();
  // demo is handled at the route level before we ever reach a live engine
  if (mode === "demo")
    throw new GenerationError("No live AI engine is connected (demo mode).", 503);
  return mode === "api" ? callViaApi(sys, prompt) : callViaClaudeCode(sys, prompt);
}

/**
 * The generic engine every generator shares.
 * form → prompt → engine (API or local CLI) → strip fences → zod-validate → one auto-retry.
 */
export async function runGenerator<T>(
  cfg: GeneratorConfig<T>,
  campaign: CampaignInput,
  extra: Record<string, string> = {}
): Promise<{ output: T; tokensUsed: number; tokens: { input: number; output: number } }> {
  const prompt = cfg.buildPrompt(campaign, extra);
  const schema = cfg.schema as z.ZodType<T>;
  const used = { input: 0, output: 0 };

  // One model call → recover a JSON object (throws only if there's none) →
  // validate. `valid` is the schema-coerced result, or null if it didn't fit.
  const attempt = async (note = ""): Promise<{ obj: unknown; valid: T | null }> => {
    const reply = await callModel(cfg.system, prompt + note);
    used.input += reply.inputTokens;
    used.output += reply.outputTokens;
    const obj = parseLooseJson(reply.text);
    const res = schema.safeParse(obj);
    return { obj, valid: res.success ? res.data : null };
  };

  let lastObj: unknown = null;

  // Attempt 1.
  try {
    const { obj, valid } = await attempt();
    if (valid !== null) return { output: valid, tokensUsed: used.input + used.output, tokens: { ...used } };
    lastObj = obj;
  } catch (err) {
    if (err instanceof GenerationError) throw err;
    // Only a JSON-parse failure earns a retry — an API/auth error must surface
    // honestly, not masquerade as "the model returned bad JSON".
    if (!(err instanceof SyntaxError)) throw mapAnthropicError(err);
  }

  // Attempt 2 — corrective retry.
  try {
    const { obj, valid } = await attempt(
      "\n\nYour previous response was not valid JSON matching the schema. Return ONLY the corrected JSON object — every field present, nothing before or after."
    );
    if (valid !== null) return { output: valid, tokensUsed: used.input + used.output, tokens: { ...used } };
    lastObj = obj ?? lastObj;
  } catch (err) {
    if (err instanceof GenerationError) throw err;
    if (!(err instanceof SyntaxError)) throw mapAnthropicError(err);
  }

  // Best effort: we have *some* JSON object. Coerce it through the (lenient)
  // schema so defaults fill any gaps, and render it rather than failing.
  if (lastObj && typeof lastObj === "object") {
    const res = schema.safeParse(lastObj);
    if (!res.success) console.warn(`[generate] best-effort output for ${cfg.id}; keys: ${Object.keys(lastObj as object).join(",")}`);
    return { output: res.success ? res.data : (lastObj as T), tokensUsed: used.input + used.output, tokens: { ...used } };
  }

  throw new GenerationError("The model did not return usable JSON after a retry. Please try again.");
}

/** One-shot repair for over-limit Google lines (ported from the handover
 *  app's repair.js): a single cheap request shortens every over-limit line
 *  without changing what it promises. Fail-soft — on any error the original
 *  lines are returned and the UI's checks still flag them. */
export async function repairLines(lines: Array<{ text: string; limit: number }>): Promise<{ lines: string[]; tokens: { input: number; output: number } }> {
  if (!lines.length) return { lines: [], tokens: { input: 0, output: 0 } };
  try {
    const sys =
      "You shorten ad lines without changing what they promise. Rewrite each line to fit its limit, counting spaces. Aim for a few characters under. Keep the meaning, add no new claims, and use whole words.";
    const prompt =
      "Shorten each line to its limit. Return ONLY a JSON array of the rewritten lines, same order, same length as the input.\n" +
      lines.map((l, i) => `${i + 1}. (limit ${l.limit}) ${l.text}`).join("\n");
    const reply = await callModel(sys, prompt);
    const raw = reply.text;
    const tokens = { input: reply.inputTokens, output: reply.outputTokens };
    const parsed = parseLooseJson(raw.trim().startsWith("[") ? `{"a":${raw}}` : raw) as { a?: unknown } | unknown[];
    const arr = Array.isArray(parsed) ? parsed : (parsed as { a?: unknown }).a;
    if (!Array.isArray(arr) || arr.length !== lines.length) return { lines: lines.map((l) => l.text), tokens };
    return {
      lines: arr.map((v, i) => {
        const t = String(v ?? "").trim();
        return t && t.length <= lines[i].limit ? t : lines[i].text;
      }),
      tokens,
    };
  } catch {
    return { lines: lines.map((l) => l.text), tokens: { input: 0, output: 0 } };
  }
}

export function mapAnthropicError(err: unknown): GenerationError {
  if (err instanceof GenerationError) return err;
  if (err instanceof Anthropic.AuthenticationError)
    return new GenerationError("Anthropic API key is missing or invalid.", 500);
  if (err instanceof Anthropic.RateLimitError)
    return new GenerationError("Rate limited by the Anthropic API. Wait a moment and retry.", 429);
  if (err instanceof Anthropic.APIError)
    return new GenerationError(`Anthropic API error (${err.status}): ${err.message}`, 502);
  return new GenerationError("Unexpected error during generation.", 500);
}
