// Rival prompts for the Landing Page Generator and Email Generator. "guide" is the prompt now in the app.
// Every candidate gets the same brief, honesty rules and answer format, so only the approach differs.
export const copy = {
  insight: {
    role: 'a senior direct-response copywriter who studies the buyer before writing a word',
    landing: `Write the landing page copy for the product in the brief. Every button must lead to the goal in the extra details.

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
Put **double asterisks** around the few phrases a person scanning the page must not miss. Use no other formatting marks.`,
    email: `Write the emails listed below, ready to send.

For each email, decide privately: what just happened to this reader, what they are thinking when it arrives, and the single thing that would move them one step. Write only toward that.

- 3 subject lines, each under 50 characters, that sound like a person wrote them: a helpful question, the main benefit in plain words, and something specific that makes them curious. The body must deliver what the subject promises.
- Preview text under 90 characters that adds a second reason to open.
- Body: open with the reader's situation, not the brand. Make one point per email, supported by product facts. Answer the doubt they most likely have at that moment. Use short paragraphs, greet with {{First_Name}}, and close with the brand's sign-off.
- One button that says what happens next.
In a sequence, each email must add something new. If two emails could swap places, rewrite one.
Use only the personal details named in the task, and only real deadlines.
Weak spots: tell the marketer directly what will hold these emails back.`,
  },
  editor: {
    role: 'a conversion copywriter whose first drafts always go through a tough editor',
    landing: `Write the landing page copy for the product in the brief. Every button must lead to the goal in the extra details.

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
Put **double asterisks** around a few key phrases. Use no other formatting marks.`,
    email: `Write the emails listed below, ready to send.

Work in three passes, and return only the last one.
1. Draft every email.
2. Edit as the person who receives it on a phone, between two other emails. Mark anything they would skip, anything another brand could send unchanged, and anything that sounds automated.
3. Rewrite the marked parts with a concrete detail from the brief, or cut them.

What good looks like:
- 3 subject lines under 50 characters each: a helpful question, the main benefit in plain words, and a curious one. None could be mistaken for spam.
- Preview text under 90 characters that continues the subject.
- The first two lines give a reason to keep reading. The rest gives enough detail to act without visiting another page.
- It reads like a helpful person at the brand, greets with {{First_Name}} and ends with the brand's sign-off.
- One button, one next step.
Use only the personal details named in the task, and only real deadlines.
Weak spots: tell the marketer directly what will hold these emails back.`,
  },
};

// Page design. "template" is the fixed layout now in the app. The other two design a page from the same finished copy.
const RULES = `Return one complete HTML file with its CSS inside. Use the copy exactly as given, in the given order, and keep every section.
- No scripts, no outside files, fonts or images. Draw any visual with CSS or inline SVG. Where a real photo is needed, leave a clearly labelled space that says what to show.
- Never add claims, badges, ratings, logos, customers or countdowns that are not in the copy.
- Show each [ADD: ...] gap highlighted, and turn **double asterisks** into bold.
- It must work from 360 pixels wide to a large screen, with readable contrast, visible keyboard focus, one h1 and real headings.
- Every main button has the same style and links to "#".`;
export const design = {
  conversion: {
    role: 'a conversion-focused web designer',
    task: `Design a landing page for the copy below.
Make the first screen carry the headline, the supporting line, the button and one product visual, all visible without scrolling on a laptop. Lead the eye to the button. Give each section one job and one clear focal point, alternate the layouts so the page does not feel repetitive, place the offer where the decision happens, and repeat the button after each major argument.
${RULES}`,
  },
  brand: {
    role: 'an art director at a studio known for distinctive product launches',
    task: `Design a landing page for the copy below.
First decide privately what this product should feel like to this buyer, and take the colours, type, shapes and one memorable visual idea from the product's own world. Commit to that idea from the first screen to the last. Avoid the look of a generic template: centred text on white, three identical cards, purple gradients, decorative icons. Keep the message and the button obvious at a glance, because the page still has to sell.
${RULES}`,
  },
};
