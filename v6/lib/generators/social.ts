import { z } from "zod";
import { GeneratorConfig } from "./types";
import { HONESTY_RULES, briefBlock } from "./prompt-shared";
import { daysBetween } from "@/lib/schedule";

/* Organic Social module — three gated generators (ported from the handover
   app's social-pillars / social-calendar / social-post templates, UPGRADES.md
   Tier 4). The gates exist because a weak pillar would spread to all 30 posts:
   pillars are approved before the calendar, the calendar before captions.
   Like lib/schedule.ts, the calendar SLOTS are computed here deterministically
   — the AI only writes words into fixed, code-owned day labels. */

/* ── shared options (the UI imports these so the selects never drift) ── */

export const CHANNEL_OPTIONS = ["Instagram", "LinkedIn", "Instagram + LinkedIn"] as const;
export const CADENCE_OPTIONS = ["3 posts a week", "Daily"] as const;

/* ── schemas (lenient philosophy from schemas.ts: enforce shape, default the rest) ── */

const str = z.string().default("");
const strArr = z.array(z.string()).default([]);

export const socialPillarsSchema = z.object({
  pillars: z
    .array(
      z.object({
        name: str, // 2–4 words, e.g. "Understand the problem"
        promise: str, // one sentence: what a follower gets from this pillar
        example_topics: strArr, // exactly 3 short topic ideas
      })
    )
    .default([]),
});
export type SocialPillarsOutput = z.infer<typeof socialPillarsSchema>;
export type SocialPillar = SocialPillarsOutput["pillars"][number];

export const socialCalendarSchema = z.object({
  posts: z
    .array(
      z.object({
        day: str, // code-owned slot label, e.g. "Week 1 · Mon"
        pillar: str, // name of the approved pillar this post belongs to
        hook: str, // the first line that earns the stop
        format: str, // Reel / Carousel / Story / Post / Text
        visual_direction: str, // one sentence a designer could shoot from
      })
    )
    .default([]),
});
export type SocialCalendarOutput = z.infer<typeof socialCalendarSchema>;
export type SocialCalendarPost = SocialCalendarOutput["posts"][number];

export const socialPostSchema = z.object({
  on_screen_text: str, // overlay for the first 3 seconds / first slide
  caption: str, // scannable caption with a clear CTA
  image_prompt: str, // detailed prompt for an image/video tool
});
export type SocialPostOutput = z.infer<typeof socialPostSchema>;

/* ── code-owned calendar slots ───────────────────────────────────── */

export type SocialSlot = { day: string; prelaunch: boolean };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function parseDay(s?: string): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s.trim())) return null;
  const d = new Date(s.trim() + "T00:00:00Z");
  return isNaN(d.getTime()) ? null : d;
}

/** 1-based campaign day on which the product launches (Day 1 = promotion
 *  start). null when either date is missing/invalid. May be < 1 (already
 *  launched) or beyond the calendar (all posts are pre-launch teasers). */
export function launchDayFromDates(promotionStart?: string, launchDate?: string): number | null {
  const promo = parseDay(promotionStart);
  const launch = parseDay(launchDate);
  if (!promo || !launch) return null;
  return daysBetween(promo, launch) + 1;
}

/** When the brief has no dates we assume launch at the start of Week 3 —
 *  halfway through either calendar shape. The UI and prompt both say so. */
export const ASSUMED_LAUNCH_DAY = 15;

/** The fixed posting slots. Daily = 30 posts over Weeks 1–5; otherwise
 *  3 a week (Mon/Wed/Fri) over Weeks 1–4 = 12 posts. Day labels are relative
 *  ("Week 1 · Mon" is the first posting day), not real calendar weekdays. */
export function buildSlots(cadence: string, launchDay: number | null): SocialSlot[] {
  const boundary = launchDay ?? ASSUMED_LAUNCH_DAY;
  const slots: SocialSlot[] = [];
  if (/daily/i.test(cadence || "")) {
    for (let d = 1; d <= 30; d++) {
      slots.push({ day: `Week ${Math.ceil(d / 7)} · ${WEEKDAYS[(d - 1) % 7]}`, prelaunch: d < boundary });
    }
  } else {
    for (let w = 1; w <= 4; w++) {
      for (const off of [0, 2, 4]) {
        slots.push({ day: `Week ${w} · ${WEEKDAYS[off]}`, prelaunch: (w - 1) * 7 + off + 1 < boundary });
      }
    }
  }
  return slots;
}

/** Recover the 1-based campaign day from a slot label like "Week 2 · Wed". */
export function dayFromLabel(label: string): number | null {
  const m = /week\s*(\d+)\D*(mon|tue|wed|thu|fri|sat|sun)/i.exec(label || "");
  if (!m) return null;
  const idx = WEEKDAYS.findIndex((w) => w.toLowerCase() === m[2].toLowerCase());
  return (parseInt(m[1], 10) - 1) * 7 + idx + 1;
}

const PRELAUNCH_RULE = `build interest; never sell — no price, no buy link, no "available now"`;
const LAUNCH_RULE = "may name the price, mention the real offer from the brief and link to the product";

function slotBlock(slots: SocialSlot[], assumed: boolean): string {
  const pre = slots.filter((s) => s.prelaunch).map((s) => s.day);
  const post = slots.filter((s) => !s.prelaunch).map((s) => s.day);
  const lines = [
    "<post_slots>",
    "These slots are fixed and computed by the app. Return exactly one post per slot, in this order, using the exact day labels.",
    pre.length ? `Before the launch (${PRELAUNCH_RULE}): ${pre.join(", ")}` : "",
    post.length ? `From the launch date (${LAUNCH_RULE}): ${post.join(", ")}` : "",
    "</post_slots>",
  ].filter(Boolean);
  if (assumed) lines.push("Assumption: the brief gives no usable promotion/launch dates, so the launch is assumed at the start of Week 3.");
  return lines.join("\n");
}

/* ── shared prompt fragments ─────────────────────────────────────── */

const STRATEGIST = `You are a social media strategist for product launches. You build organic content systems that earn attention instead of buying it, you never confuse an organic post with an ad, and you keep every idea concrete enough to shoot tomorrow.\n\n${HONESTY_RULES}`;

const COPYWRITER = `You are a social media copywriter. You write scroll-stopping, honest captions in the brand's voice — plain spoken language, short lines, no hype.\n\n${HONESTY_RULES}`;

function pillarsBlock(extra: Record<string, string>): string {
  const raw = (extra.approved_pillars || "").trim();
  return raw
    ? `The user has reviewed and APPROVED these content pillars — every post must belong to exactly one of them, by name:\n${raw}`
    : "No approved pillars were provided. Assumption: use three pillars balancing education, community and product, and name them consistently.";
}

function captionRules(channels: string): string {
  const insta = channels.includes("Instagram");
  const li = channels.includes("LinkedIn");
  if (insta && li)
    return 'The caption must work on both Instagram and LinkedIn: keep it under 1300 characters including hashtags, at most 5 hashtags at the very end, and make the first line work on its own — both feeds cut the caption off early.';
  if (li)
    return 'LinkedIn caption: keep it under 1300 characters, at most 3 hashtags, no hashtag walls, and put the hook in the first two lines — LinkedIn hides everything after them behind "see more".';
  return 'Instagram caption: keep it under 2200 characters including hashtags, at most 8 hashtags at the very end, and make the first line work on its own — the feed shows only about 125 characters before "more".';
}

/* ── 1 · social_pillars ──────────────────────────────────────────── */

export const socialPillars: GeneratorConfig = {
  id: "social_pillars",
  label: "Social: content pillars",
  description: "The 3 recurring themes every organic post belongs to — approved before any post is planned.",
  formFields: [
    {
      name: "channels",
      label: "Channels",
      type: "select",
      required: true,
      options: [...CHANNEL_OPTIONS],
      help: "Where you'll post. Start with one or two channels you can keep up with.",
    },
    {
      name: "cadence",
      label: "Posting cadence",
      type: "select",
      required: true,
      options: [...CADENCE_OPTIONS],
      help: "3 posts a week is the sustainable default.",
    },
  ],
  system: STRATEGIST,
  buildPrompt: (c, extra) => {
    const channels = extra.channels || CHANNEL_OPTIONS[0];
    const cadence = extra.cadence || CADENCE_OPTIONS[0];
    return `Define the organic social strategy for the product below as exactly 3 content pillars.
Channels: ${channels}. Posting cadence: ${cadence}.

${briefBlock(c, extra)}

A content pillar is a recurring theme the account keeps returning to, so followers know what to expect. Together the 3 pillars must balance education, community and product — one pillar each, in that order:
1. Education — teach the audience about the problem in the brief and what actually helps.
2. Community — real customers and real conversation. The brief contains no customer stories, so any example topic that needs real customer material must use an [ADD: …] placeholder (e.g. "[ADD: customer photo + their words]"). Never invent customers, quotes or results.
3. Product — the product and its mechanism, shown rather than sold, without turning every post into an ad.

Return a JSON object with "pillars": an array of exactly 3 objects, each with:
- name: 2–4 plain words a non-marketer would understand.
- promise: one sentence — what a follower gets from this pillar.
- example_topics: exactly 3 short topic ideas, each specific to this brief (no generic filler like "share tips").

Rules:
- Fit the channels and cadence above; match the brand tone.
- Ground every topic in a fact from the brief; start anything inferred with "Assumption:".`;
  },
  schema: socialPillarsSchema,
};

/* ── 2 · social_calendar ─────────────────────────────────────────── */

export const socialCalendar: GeneratorConfig = {
  id: "social_calendar",
  label: "Social: posting calendar",
  description: "A 4-week (or 30-day) organic posting plan built on the approved pillars, with code-owned day slots.",
  formFields: [
    {
      name: "approved_pillars",
      label: "Approved pillars (JSON)",
      type: "textarea",
      required: true,
      help: "The pillars exactly as approved in step 1 — the calendar is built on them.",
    },
    { name: "channels", label: "Channels", type: "select", required: true, options: [...CHANNEL_OPTIONS] },
    { name: "cadence", label: "Posting cadence", type: "select", required: true, options: [...CADENCE_OPTIONS] },
    { name: "launch_date", label: "Product launch date", type: "text", placeholder: "YYYY-MM-DD", help: "Posts before this date never sell." },
    { name: "promotion_start", label: "Promotion starting date", type: "text", placeholder: "YYYY-MM-DD", help: "Day 1 of the calendar." },
  ],
  system: STRATEGIST,
  buildPrompt: (c, extra) => {
    const channels = extra.channels || CHANNEL_OPTIONS[0];
    const cadence = extra.cadence || CADENCE_OPTIONS[0];
    const launchDay = launchDayFromDates(extra.promotion_start, extra.launch_date);
    const regenRow = (extra.regenerate_row || "").trim();

    /* Row-regenerate mode: replace ONE post, same slot, different angle. */
    if (regenRow) {
      let slotDay: number | null = null;
      try {
        slotDay = dayFromLabel(((JSON.parse(regenRow) as { day?: string }).day || "").toString());
      } catch {
        slotDay = null;
      }
      const boundary = launchDay ?? ASSUMED_LAUNCH_DAY;
      const slotRule =
        slotDay == null
          ? `If this slot falls before the launch date, ${PRELAUNCH_RULE}; a slot on or after the launch date ${LAUNCH_RULE}.`
          : slotDay < boundary
            ? `This slot falls BEFORE the launch: ${PRELAUNCH_RULE}.`
            : `This slot is in the launch window: it ${LAUNCH_RULE}.`;
      return `You are replacing ONE post in an approved organic social calendar for the product below. Channels: ${channels}.

${briefBlock(c, extra)}

${pillarsBlock(extra)}

The post to replace:
${regenRow}

Return a JSON object with "posts": an array containing exactly ONE replacement post — a genuinely different angle and hook for the same slot, not a reword. The object has: day, pillar, hook, format, visual_direction.

Rules:
- Keep the exact same day label and the same pillar.
- ${slotRule}
- format: one of Reel, Carousel, Story, Post, Text — it must suit the channels (LinkedIn has no Reels or Stories; use Post, Carousel or Text there).
- visual_direction: one sentence a designer could shoot from, using no materials that don't exist — real customer material becomes an [ADD: …] placeholder.
- Match the brand tone; plain language; no clickbait.`;
    }

    /* Full-calendar mode. */
    const slots = buildSlots(cadence, launchDay);
    const shape = /daily/i.test(cadence) ? "one post a day for 30 days (Weeks 1–5)" : "3 posts a week (Mon/Wed/Fri) for 4 weeks";
    return `Plan ${slots.length} organic social posts — ${shape} — for the product below. Channels: ${channels}.

${briefBlock(c, extra)}

${pillarsBlock(extra)}

${slotBlock(slots, launchDay == null)}

Return a JSON object with "posts": an array of exactly ${slots.length} objects, one per slot in order, each with:
- day: the slot's exact day label from the list above.
- pillar: the name of the approved pillar this post belongs to.
- hook: the post's first line — one concrete sentence that earns the stop, in the brand tone, no clickbait.
- format: one of Reel, Carousel, Story, Post, Text — suited to the channels (LinkedIn has no Reels or Stories; use Post, Carousel or Text there).
- visual_direction: one sentence a designer could shoot from tomorrow.

Rules:
- Spread the posts evenly across the pillars; never the same pillar three slots in a row; never two near-identical hooks.
- Posts in pre-launch slots build curiosity about the problem and the mechanism without selling. Posts in launch-window slots may use the real offer from the brief — nothing invented.
- Community posts that need real customer material must say so with an [ADD: …] placeholder, never invented content.
- Start anything inferred (not stated in the brief) with "Assumption:".`;
  },
  schema: socialCalendarSchema,
};

/* ── 3 · social_post ─────────────────────────────────────────────── */

export const socialPost: GeneratorConfig = {
  id: "social_post",
  label: "Social: caption for one post",
  description: "Everything needed to produce one approved calendar post: on-screen text, caption with CTA, image-tool prompt.",
  formFields: [
    {
      name: "post",
      label: "Planned post (JSON)",
      type: "textarea",
      required: true,
      help: "One row from the approved calendar — day, pillar, hook, format, visual direction.",
    },
    { name: "channels", label: "Channels", type: "select", required: true, options: [...CHANNEL_OPTIONS] },
  ],
  system: COPYWRITER,
  buildPrompt: (c, extra) => {
    const channels = extra.channels || CHANNEL_OPTIONS[0];
    return `Write everything needed to produce this ONE organic social post for the product below. Channels: ${channels}.

${briefBlock(c, extra)}

The planned post, from the user's approved calendar — keep its angle, pillar and format:
${(extra.post || "").trim() || "(not provided — write one strong organic post from the brief)"}

Return a JSON object with exactly these fields:
- on_screen_text: the overlay text for the first 3 seconds of a video, or the headline of the first slide/image — under 12 words, strong on its own.
- caption: easy to scan — short lines with line breaks, one idea per line, and a clear call to action at the end. ${captionRules(channels)}
- image_prompt: a detailed prompt for an image or video generation tool — subject, setting, mood, lighting, composition, and the aspect ratio that fits the post's format. Describe scenes, not real people presented as customers; never invent brand photos or logos.

Rules:
- If the planned post falls before the launch date, it builds interest: no price, no buy link, no "available now" — the call to action is follow/save/comment. A launch-window post may use the real offer from the brief and link to the product.
- Real customer material you don't have becomes an [ADD: …] placeholder — never an invented quote, photo or result.
- Match the brand tone; start anything inferred with "Assumption:".`;
  },
  schema: socialPostSchema,
};
