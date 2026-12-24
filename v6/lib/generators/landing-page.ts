import { GeneratorConfig } from "./types";
import { landingPageSchema } from "./schemas";
import { HONESTY_RULES, briefBlock, styleFromExtra, LANDING_STYLE } from "./prompt-shared";

/* Three blind-tested copy styles ("Answers buyer doubts" won landing pages
   10/12; no universal winner, so all three ship). Pick via extra.style. */

const config: GeneratorConfig = {
  id: "landing_page",
  label: "Landing Page Generator",
  description: "Landing-page copy in three selectable styles, built for scannability and honest proof.",
  formFields: [
    { name: "seo_keywords", label: "SEO keywords", type: "text", placeholder: "comma-separated", help: "Keywords the page should rank for." },
    {
      name: "page_goal",
      label: "Page goal",
      type: "select",
      required: true,
      options: ["Sign up", "Purchase", "Book a demo", "Download", "Join waitlist"],
    },
  ],
  system: `${LANDING_STYLE.classic.role}\n\n${HONESTY_RULES}`,
  buildPrompt: (c, extra) => {
    const style = LANDING_STYLE[styleFromExtra(extra)];
    return `${style.role}

${HONESTY_RULES}

Write landing-page copy for the product below, optimized for the goal "${extra.page_goal || "Purchase"}".

${briefBlock(c, extra)}

SEO keywords to weave in naturally: ${extra.seo_keywords?.trim() || "(none — write naturally)"}

APPROACH
${style.approach}

OUTPUT RULES
- hero: h1, subheadline (the mechanism, validating the h1), cta_text (says what happens next), microcopy (one reassuring line under the button).
- problem, then solution.intro and at least 3 bullet_benefits.
- social_proof_placeholder: an "[ADD: …]" placeholder naming the doubt a real quote should settle — never an invented quote.
- offer: plain terms, a reason to act now using only real deadlines.
- faq: at least 3 real objections with honest answers.
- final_cta: closing headline + button text.
- Match the brand tone; keep sentences short and scannable.

Return a JSON object with EXACTLY these keys and types:
{"hero": {"h1": string, "subheadline": string, "cta_text": string, "microcopy": string}, "problem": string, "solution": {"intro": string, "bullet_benefits": [string]}, "social_proof_placeholder": string, "offer": string, "faq": [{"q": string, "a": string}], "final_cta": {"headline": string, "cta_text": string}}`;
  },
  schema: landingPageSchema,
};

export default config;
