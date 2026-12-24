import { GeneratorConfig } from "./types";
import { emailSequenceSchema } from "./schemas";
import { HONESTY_RULES, briefBlock, styleFromExtra, EMAIL_STYLE } from "./prompt-shared";
import { buildSchedule, scheduleBlock } from "@/lib/schedule";

/* Three blind-tested copy styles ("Sharp and edited" won emails 9/12; no
   universal winner, so all three ship). Pick via extra.style. When the brief
   has launch/promotion dates, the send schedule is computed by code and the
   AI writes words only. */

const config: GeneratorConfig = {
  id: "email_sequence",
  label: "Email Generator",
  description: "Full lifecycle email copy in three selectable styles, with code-owned send dates.",
  formFields: [
    {
      name: "sequence_type",
      label: "Sequence type",
      type: "select",
      required: true,
      options: ["Product launch", "Welcome", "Abandoned cart", "Promotional", "Re-engagement", "Newsletter", "Educational"],
    },
    { name: "email_count", label: "Number of emails", type: "number", placeholder: "3", required: true },
    { name: "tone", label: "Tone", type: "text", placeholder: "warm, artisanal, helpful" },
  ],
  system: `${EMAIL_STYLE.classic.role}\n\n${HONESTY_RULES}`,
  buildPrompt: (c, extra) => {
    const style = EMAIL_STYLE[styleFromExtra(extra)];
    const kind = extra.sequence_type || "Welcome";
    const isLaunch = kind === "Product launch";
    const sched = isLaunch ? buildSchedule(extra.promotion_start, extra.launch_date) : { slots: [] };
    const count = sched.slots.length || Math.max(1, Math.min(7, parseInt(extra.email_count || "3", 10) || 3));

    return `${style.role}

${HONESTY_RULES}

Write a complete ${kind} email sequence of exactly ${count} email(s) for the product below.

${briefBlock(c, extra)}
${sched.slots.length ? "\n" + scheduleBlock(sched.slots) + "\n" : ""}
Tone override: ${extra.tone?.trim() || "(use the brief's brand tone)"}

APPROACH
${style.approach}

OUTPUT RULES
- Produce exactly ${count} email(s) in "emails", in send order.
- Each email: send_timing${sched.slots.length ? " (use the fixed dates above, e.g. \"Teaser — 2027-01-06\")" : ' (e.g. "Send 1 hour after signup")'}, subject_line and a genuinely different subject_line_variant_b (different strategy, not a reword), preview_text, full body, and a cta.
- Use {{First_Name}} where a name would appear. For cart/checkout sequences also use {{Cart_Items_Summary}}.
${isLaunch ? "- Emails dated before the launch date must not sell or name a buy link — the product is not on sale yet.\n" : ""}- Match the sequence type's job. Keep it warm and human. No exclamation-mark spam.`;
  },
  schema: emailSequenceSchema,
};

export default config;
