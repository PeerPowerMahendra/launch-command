import { GeneratorConfig } from "./types";
import { campaignWorkspaceSchema } from "./schemas";
import { HONESTY_RULES, briefBlock } from "./prompt-shared";
import { buildSchedule, scheduleBlock } from "@/lib/schedule";

/* The campaign prompt deliberately keeps the course's winning wording — it won
   a blind test 11/12 against a stricter rewrite (strict per-ad instructions
   made ads shorter and answer fewer buyer worries). Hard FORMAT limits, soft
   CONTENT latitude. We add our audience-targeted ad-set structure on top. */

const config: GeneratorConfig = {
  id: "campaign_workspace",
  label: "Campaign Workspace",
  description: "The strategic anchor: persona, positioning, Meta ad sets, Google ads, email plan, and weak spots.",
  formFields: [
    {
      name: "ad_set_count",
      label: "Meta audiences (ad sets)",
      type: "select",
      options: ["2", "1", "3"],
      help: "Each audience gets its own ad set with its own targeting.",
    },
  ],
  system:
    `You are a Principal Marketing Operations Director and Systems Architect. You produce tight, specific, non-generic launch strategy grounded in the customer's real problem. You never pad with marketing cliches. You respect exact character limits.\n\n${HONESTY_RULES}`,
  buildPrompt: (c, extra) => {
    const setCount = Math.min(3, Math.max(1, parseInt(extra.ad_set_count || "2", 10) || 2));
    const sched = buildSchedule(extra.promotion_start, extra.launch_date);
    return `I want you to build a comprehensive, standalone, and visually organized "Omnichannel Campaign Workspace" for the product launch in the brief below. One persona must run consistently through every asset.

${briefBlock(c, extra)}
${sched.slots.length ? "\n" + scheduleBlock(sched.slots) + "\n" : ""}
The workspace contains the following marketing modules:

- executive_summary: the target audience, core positioning statement, and primary KPIs — one crisp paragraph in plain language.
- persona: the main buyer in detail. If the brief describes the audience, keep it. Derive pain_points directly from the core problem, restated in the customer's own words. Start anything you infer with "Assumption:".
- meta_ad_sets: exactly ${setCount} ad set(s), each for a DIFFERENT realistic audience segment. Per ad set:
  - name: a short audience label (e.g. "Stressed professionals 28-45").
  - audience: one sentence — who they are and why this problem bites them.
  - targeting: one human-readable line — geo · 3-5 interest keywords · placements.
  - ads: exactly 3, balancing the Hook, Story, and Offer angles, written FOR that ad set's audience. Open each with a short line that works alone, because Meta hides text after about 125 characters. Then give the ad room, in short paragraphs. If the brief has no offer, lead the Offer ad with the product and its price. Keep headline under 40 characters and description under 30 — hard limits. Add a visual_idea for each ad: one sentence describing the image or video that would stop the scroll.
- google_ads: 15 short headlines and 4 descriptions. Google rejects headlines over 30 characters and descriptions over 90, counting spaces — hard limits, count characters.
- email_overview: ${sched.slots.length ? "one item per fixed schedule slot above — use its date in send_timing" : 'at least 3 items, each a send_timing (e.g. "Day 0 — launch")'} and a one-line goal. This is a PLAN only, not full email copy.
- weak_spots: what will hold this campaign back, said directly to the marketer — claims that need proof, parts that sound like competitors, and details missing from the brief. At least 3, specific.

Match the brand tone in every line. Now populate the campaign workspace.`;
  },
  schema: campaignWorkspaceSchema,
};

export default config;
