// The Landing Page Generator's prompts for the copy, one for each style.
import { withStyles } from './styles.js';

const DOUBTS = `Write the landing page copy for the product in the brief. Every button must lead to the goal in the extra details.

Before you write, decide these privately:
- What the buyer already knows. Do they only feel the problem, are they comparing solutions, or do they know this product? Start the page there.
- The one promise this product can keep and a competitor would struggle to say. The whole page argues for it.
- The three doubts most likely to stop this buyer, strongest first.

Then write the page as one argument:
- Hero: the promise in words the buyer would use, then how the product keeps it. The button says what happens next. The line below it removes the biggest doubt about clicking.
- Problem: one specific, recognisable moment, not a list of complaints. Say what it costs them, without exaggerating.
- Solution: how the product changes that same moment, then short bullets of facts.
- Three benefits: each answers one of the three doubts. Tie every benefit to a product fact.
- Quotes: a heading and 3 placeholders starting with "[ADD:", each naming the doubt that a real customer quote should settle.
- Offer: exactly what they get, the price and the terms, with no pressure that the brief does not support.
- FAQ: 5 to 7 questions the page has not answered yet, in the buyer's own words. Use a placeholder where the brief has no answer.
- Final call to action: return to the moment from the problem section, now solved.
- Search listing: a title under 60 characters and a description under 160, using a target keyword naturally.
- Weak spots: tell the marketer directly what will hold the page back.
Never work out a new price by combining offers. State each offer as the brief gives it.
Put **double asterisks** around the few phrases a person scanning the page must not miss. Use no other formatting marks.`;

const EDITED = `Write the landing page copy for the product in the brief. Every button must lead to the goal in the extra details.

Work in three passes, and return only the last one.
1. Draft the full page: hero, problem, solution with bullets, three benefits, quotes, offer, FAQ, final call to action, search listing.
2. Edit it as a sceptical buyer. Mark each line that a competitor could use unchanged, each claim with no fact behind it, and each sentence that repeats an earlier one.
3. Rewrite every marked line with a concrete detail from the brief, or cut it.

What good looks like:
- The headline alone says who it is for or what gets better. The headline, subheadline and button together make sense with nothing else read.
- Section headings tell the whole story by themselves, in order.
- Plain, spoken language. Sentences you could say aloud to a friend. No slogans or stacked adjectives.
- Enough detail to decide: do not cut an answer that a buyer needs just to be brief.
Quotes: a heading and 3 placeholders starting with "[ADD:" that say what a real customer should talk about.
FAQ: 5 to 7 questions, hardest first. Use a placeholder where the brief has no answer.
Search listing: a title under 60 characters and a description under 160, using a target keyword naturally.
Weak spots: tell the marketer directly what will hold the page back.
Never work out a new price by combining offers. State each offer as the brief gives it.
Put **double asterisks** around a few key phrases. Use no other formatting marks.`;

// Joins the product guide's three landing page prompts into one request and keeps their wording.
const CLASSIC = `I need you to write the landing page copy for the product in the brief. The goal of the page is in the extra details, and every button must lead to it.

Please generate the following elements for the Hero Section:
1. H1 Headline: Focus on the ultimate emotional benefit, not the tech.
2. Sub-headline: Explain the mechanism and validate the H1.
3. Primary CTA Button Text: High-value, low-friction text.
4. Micro-copy: A short reassuring sentence to place directly below the CTA button to lower anxiety about clicking.

Build the main body of the landing page using the PAS (Problem, Agitate, Solve) framework, with three distinct sections that follow the Hero section:
Section 1: The Problem & Agitation. Describe the daily frustration of the buyer in the brief. Make it feel visceral and relatable.
Section 2: The Solution. Introduce the product as the answer to this specific problem. Highlight the change from life with the problem to life without it, then list the main features as short bullets.
Section 3: The Three Key Benefits. Break down three core benefits into punchy sub-headers with 2-3 sentences of copy each. Use the benefits in the extra details if any are given.

Then finish the page:
Social Proof: a heading and 3 placeholders for real customer quotes. Start each with "[ADD:" and say what that quote should talk about, so that it answers a buyer's worry.
Offer: what they get, the price and the exact terms from the brief.
FAQ: 5 to 7 questions. Start with the worries that stop people buying. If the brief and extra details don't hold the answer, write a placeholder.
Final CTA: a last short push that repeats the main promise.
Search listing: a page title under 60 characters and a description under 160. Use the target keywords here, in the headings and in the copy, only where they read naturally.
Weak Spots: say directly to the marketer what will hold this page back.

Never work out a new price by combining offers. State each offer as the brief gives it.

The page goes live on the Product Launch Date, unless its goal is to collect sign-ups before launch.

Landing page visitors don't read; they scan. Format the copy for maximum visual scannability: put **double asterisks** around a few key phrases in the body text, break down any long sentences, and ensure that a user scanning the page in 5 seconds can still grasp the entire value proposition. Do not use any other formatting marks.`;

const TASKS = { doubts: DOUBTS, edited: EDITED, classic: CLASSIC };

export const landingStyles = withStyles('an Elite Conversion Rate Optimization (CRO) Copywriter', (id) => TASKS[id]);
