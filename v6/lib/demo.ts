import type { CampaignInput, PageType } from "./generators/types";

/**
 * Static sample output shown in "demo" mode (no AI engine connected) and by
 * the "Try an example" picker. Same shape as each generator's schema so the
 * real output UI renders it exactly like a live generation. The brief's
 * product, offer, category, problem and mechanism are woven through so each
 * example reads as if it were written for that specific product.
 */

/** Tidy a free-text field into a clean clause (single spaces, no trailing dot). */
function clause(s: string | undefined, fallback: string): string {
  const t = (s || "").trim().replace(/\s+/g, " ").replace(/[.。]+$/, "");
  return t || fallback;
}
/** Lowercase the first letter so a clause can be dropped mid-sentence. */
function lc(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

export function buildDemoOutput(pageType: PageType, c: CampaignInput): unknown {
  const name = (c.product_name || "").trim() || "Your Product";
  const offer = clause(c.offer, "the launch offer");
  const short = name.length > 22 ? name.slice(0, 22) : name;
  const category = clause(c.category, "your product");
  const problem = clause(c.core_problem, "the problem you keep working around");
  const mechanism = clause(c.usp, "a mechanism built to fix the cause, not the symptom");
  const audience = (c.target_audience || "").trim();
  const who = audience || "people who've tried the obvious fixes and are done settling";

  if (pageType === "campaign_workspace") {
    return {
      executive_summary: `${name} is a ${lc(category)} for ${lc(who)}. It works because of ${lc(mechanism)} — so it fixes the real problem instead of masking it, and the campaign says exactly that in plain language.`,
      persona: {
        name: "Maya",
        age_range: "28–42",
        location: audience ? `Skews toward: ${audience}` : "Urban & suburban, mobile-first",
        current_alternatives: "Cheap quick fixes and whatever the market leader sells",
        desires: `A ${lc(category)} that finally works without constant effort or second-guessing`,
        pain_points: `${problem}. I'm tired of wasting money on things that half-work.`,
      },
      meta_ad_sets: [
        {
          name: audience ? audience.slice(0, 44) : "People living with the problem",
          audience: `${who.charAt(0).toUpperCase()}${who.slice(1)} — the problem costs them time or money every week.`,
          targeting: "US · 4-5 interests near your category · Facebook + Instagram feeds",
          ads: [
            { angle: "Hook", primary_text: `Still dealing with this: ${lc(problem)}?\n${short} was built for the moment you decide you're done.`, headline: "Stop tolerating it. Fix it.", description: "The fix that holds up.", cta: "Learn More", visual_idea: "Close crop of the exact moment the problem strikes, product entering from the side." },
            { angle: "Story", primary_text: `"I'd tried every ${lc(category)} before ${short}."\nTwo weeks in, I stopped thinking about the problem. Real relief, no gimmicks.`, headline: "It finally just worked", description: "From a skeptic like you.", cta: "See the story", visual_idea: "[ADD: real customer photo] — until then, honest before/after of the daily routine." },
            { angle: "Offer", primary_text: `Launch week only: ${offer}.\nIf you've waited for the right moment to fix this, it's now.`, headline: "Launch offer ends soon", description: "Claim it before it's gone.", cta: "Get the offer", visual_idea: "Product on a clean pedestal, offer text as large type beside it." },
          ],
        },
        {
          name: "Gift buyers & recommenders",
          audience: "People close to someone with the problem — they buy the fix as a gift or send the link.",
          targeting: "US · gifting, your category, life events · Facebook + Instagram feeds",
          ads: [
            { angle: "Hook", primary_text: `Know someone still fighting ${lc(problem)}?\n${short} is the gift that actually ends it.`, headline: "The gift that fixes it", description: "They'll thank you weekly.", cta: "Learn More", visual_idea: "Gift-wrapped product mid-unwrap, recipient's surprised face out of focus." },
            { angle: "Story", primary_text: `"I sent ${short} to my sister. She stopped complaining in a week."\nBe that person.`, headline: "Be the one who fixed it", description: "Loved by recipients.", cta: "See the story", visual_idea: "[ADD: real recipient photo] — two phones side by side showing the thank-you text." },
            { angle: "Offer", primary_text: `${offer}.\nSend it to someone who needs it before the window closes.`, headline: "Gift the launch offer", description: "Ends this week.", cta: "Get the offer", visual_idea: "Product beside a handwritten gift note, warm light." },
          ],
        },
      ],
      google_ads: {
        headlines: [`${short}: Fix It, Don't Mask It`, "The Fix That Holds", "Built for Real Life", "Works From Day One", "No More Half-Measures", "Loved by Early Users", "Launch Week: Save Big", "Free Extra This Week", "30-Day Guarantee", "Try It Risk-Free"],
        descriptions: [
          `${mechanism}. Feel the difference from day one.`,
          `Tried every ${lc(category)}? This was built for exactly that. Simple, proven, no gimmicks.`,
          "Launch pricing won't last. Claim the offer before the window closes this week.",
          "Real customers, real results. See why early users say it finally just works.",
        ],
      },
      email_overview: [
        { send_timing: "Day 0 — launch", goal: "Announce the launch, plant the hook, drive first visit." },
        { send_timing: "Day 2 — deep-dive", goal: `Explain how it works (${lc(mechanism)}) and handle the top objection.` },
        { send_timing: "Day 5 — urgency", goal: "Close the launch offer with a clear deadline." },
      ],
      weak_spots: [
        "Assumption: the audience was inferred from the problem — confirm it against real customers.",
        `No proof in the brief backs the key claim (${lc(mechanism)}) — collect one testable fact or a testimonial.`,
        "The offer has no stated end date, so urgency copy stays soft until you give a real deadline.",
      ],
    };
  }

  if (pageType === "landing_page") {
    return {
      hero: {
        h1: `Finally fix ${lc(problem)} — without the guesswork`,
        subheadline: `${name} works because of ${lc(mechanism)}, so the problem stops coming back.`,
        cta_text: "Start now",
        microcopy: "No card required · 30-day guarantee",
      },
      problem: `You've bought the quick fixes. They work for a week, then you're back to ${lc(problem)} — out of pocket and still dealing with it.`,
      solution: {
        intro: `${name} is the definitive ${lc(category)}: ${lc(mechanism)}, and it holds up in daily life.`,
        bullet_benefits: ["Works from day one, not week three", "Nothing to fuss over — set it and forget it", "Built and tested for real conditions, not a lab"],
      },
      social_proof_placeholder: "[ADD: a real customer quote that answers the buyer's biggest doubt — never publish an invented one]",
      offer: `Launch week only: ${offer}.`,
      faq: [
        { q: "Is this just another quick fix?", a: "No — it addresses the cause, which is why it keeps working." },
        { q: "What if it doesn't work for me?", a: "30-day money-back guarantee, no questions." },
        { q: "How fast will I see a difference?", a: "Most people notice from the first use." },
      ],
      final_cta: { headline: "Stop patching the problem. Fix it.", cta_text: "Get started" },
    };
  }

  if (pageType === "social_pillars") {
    return {
      pillars: [
        { name: "Teach the fix", promise: `Show exactly how ${lc(mechanism)} solves ${lc(problem)} — one concrete lesson per post.`, example_topics: ["The mistake most people make first", "What actually causes the problem", "A 30-second check you can do today"] },
        { name: "Real people, real proof", promise: "Community voices and honest results — never invented.", example_topics: ["[ADD: a real customer story — never invent one]", "[ADD: a before/after from a real user]", "Answer the week's most-asked question"] },
        { name: "Behind the product", promise: `Why ${short} exists and how it's made — credibility through openness.`, example_topics: ["Why we built it this way", "What it costs to make honestly", "The feature we said no to"] },
      ],
    };
  }

  if (pageType === "social_calendar") {
    const FORMATS = ["Reel", "Carousel", "Post", "Story"];
    const PILLARS = ["Teach the fix", "Real people, real proof", "Behind the product"];
    const DAYS = ["Mon", "Wed", "Fri"];
    const posts = [];
    for (let w = 1; w <= 4; w++) {
      for (let d = 0; d < 3; d++) {
        const i = (w - 1) * 3 + d;
        posts.push({
          day: `Week ${w} · ${DAYS[d]}`,
          pillar: PILLARS[i % 3],
          hook: i % 3 === 0 ? `Still fighting ${lc(problem)}? Here's why.` : i % 3 === 1 ? "[ADD: real customer moment to feature]" : `The decision behind ${short} nobody asked about`,
          format: FORMATS[i % 4],
          visual_direction: i % 2 === 0 ? "Close-up of the problem moment, text overlay with the hook" : "Simple talking-head or product-in-hand, natural light",
        });
      }
    }
    return { posts };
  }

  if (pageType === "social_post") {
    return {
      on_screen_text: `Still dealing with ${lc(problem)}?`,
      caption: `${short} exists because ${lc(problem)} shouldn't be normal. ${mechanism}. ${offer ? `Right now: ${offer}.` : ""} Comment "HOW" and we'll send the details. #${short.replace(/[^a-zA-Z0-9]/g, "")} #launch`,
      image_prompt: `Clean product shot of ${short} beside a visual metaphor for the problem it solves, warm natural light, no text in image`,
    };
  }

  // email_sequence
  return {
    emails: [
      { send_timing: "Send immediately", subject_line: `Welcome to ${short}`, subject_line_variant_b: "You're in — here's step one", preview_text: "Two minutes to your first win.", body: `Hi {{First_Name}}, welcome. You bought ${name} to fix one thing: ${lc(problem)}. Here's the single most important first step, and what to expect this week.`, cta: "Take step one" },
      { send_timing: "Send day 2", subject_line: "The one thing most people miss", subject_line_variant_b: `Getting the most from ${short}`, preview_text: "A 30-second tweak that changes everything.", body: `Hi {{First_Name}}, ${name} works because of ${lc(mechanism)} — but most people skip one step. Do it and results come faster. Here's how.`, cta: "See how" },
      { send_timing: "Send day 5", subject_line: "Before your launch offer ends", subject_line_variant_b: "Quick question, {{First_Name}}", preview_text: `${offer} — last reminder.`, body: "Hi {{First_Name}}, your launch offer closes soon. If you've been on the fence, this is the moment.", cta: "Claim it now" },
    ],
  };
}
