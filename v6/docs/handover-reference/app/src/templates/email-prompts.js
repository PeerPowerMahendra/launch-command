// The Email Generator's prompts. Each kind of email has a `situation`, used by two styles, and its own
// `classic` prompt. The classic ones keep the product guide's wording where the guide has a prompt.
import { buildEmailSchedule } from '../schedule.js';
import { withStyles } from './styles.js';

const DOUBTS = `Write the emails listed below, ready to send.

For each email, decide privately: what just happened to this reader, what they are thinking when it arrives, and the single thing that would move them one step. Write only toward that.

- 3 subject lines, each under 50 characters, that sound like a person wrote them: a helpful question, the main benefit in plain words, and something specific that makes them curious. The body must deliver what the subject promises.
- Preview text under 90 characters that adds a second reason to open.
- Body: open with the reader's situation, not the brand. Make one point per email, supported by product facts. Answer the doubt they most likely have at that moment. Use short paragraphs, greet with {{First_Name}}, and close with the brand's sign-off.
- One button that says what happens next.
In a sequence, each email must add something new. If two emails could swap places, rewrite one.
Use only the personal details named in the task, and only real deadlines.
Weak spots: tell the marketer directly what will hold these emails back.`;

const EDITED = `Write the emails listed below, ready to send.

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
Weak spots: tell the marketer directly what will hold these emails back.`;

const CLASSIC = `Write full, ready-to-send copy for every email listed below: 3 subject lines, preview text, the complete body and one button.
- Subject lines: avoid cheesy sales language. Make the first a direct, helpful question, the second the main benefit in plain words and the third curious. Keep each under 50 characters.
- Preview text: add to the subject instead of repeating it. Keep it under 90 characters.
- Body: short paragraphs, and enough room to answer a real buyer worry. Start with a greeting that uses {{First_Name}} and end with the brand's sign-off.
- Weak Spots: say directly to the marketer what will hold these emails back, such as claims that need proof or details missing from the brief.`;

const NAME = '{{First_Name}}';
const CART = '{{Cart_Items_Summary}}';

const input = (key, label, hint, options = {}) => ({ key, label, hint, required: false, maxLength: 2000, ...options });

export const emailKinds = [
  {
    id: 'email-launch',
    name: 'Product launch',
    about: 'The emails from your Campaign Workspace plan, on your two dates',
    usesPlan: true,
    hasExample: true,
    inputs: [],
    emails: (dates) => buildEmailSchedule(dates).map(({ id, name, date, purpose }) => ({ id, name, timing: date, purpose })),
    situation: `a launch for the product in the brief: an announcement, a closer look at the benefits and a last call, with teaser emails if there is time before launch. The readers are on the brand's email list.
Urgency may use only a real deadline from the brief. Before the Product Launch Date the product is not on sale, so do not ask anyone to buy it. Personal detail you may use: {{First_Name}}.`,
    classic: `I need you to write the launch email sequence for the product in the brief: Announcement, Benefit Deep-Dive, and Urgency/Scarcity, with teaser emails if there is time before launch.
Urgency may use only a real deadline from the brief. Before the Product Launch Date the product is not on sale, so do not ask anyone to buy it.`,
  },
  {
    id: 'email-welcome',
    name: 'Welcome',
    about: 'For new subscribers',
    inputs: [
      input('signup', 'What they signed up for', 'e.g. Skincare tips from our website pop-up'),
      input('gift', 'Welcome gift you can really give', 'e.g. 10% off with code HELLO10'),
    ],
    emails: () => [
      { id: 'welcome', name: 'Email 1: Welcome', timing: 'Right after sign-up', purpose: 'Thank them, deliver what they signed up for, and say what to expect from these emails.' },
      { id: 'why', name: 'Email 2: Why this product', timing: '2 days later', purpose: 'Name the problem they live with and show how the product solves it.' },
      { id: 'first-step', name: 'Email 3: First step', timing: '5 days later', purpose: 'Answer the worry most likely to stop them, then invite them to take the first step.' },
    ],
    situation: `a person has just joined the email list. They have not bought anything, so be warm and helpful, not urgent. Personal detail you may use: {{First_Name}}.`,
    classic: `I need you to write a welcome email sequence for the product in the brief.
The Behavioral Trigger: a person has just joined the email list. They have not bought anything.
Tone: warm and helpful, not urgent or pushy.`,
  },
  {
    id: 'email-education',
    name: 'Educational',
    about: 'Builds trust with helpful content',
    inputs: [
      input('topic', 'What to teach', 'e.g. How to choose a sunscreen for humid weather'),
      input('stories', 'Real customer stories you may use', 'Paste real ones only. Leave empty and you get a marked gap'),
      input('finalOffer', 'What you can offer at the end', 'e.g. A free 15-minute consultation'),
    ],
    emails: () => [
      { id: 'teach', name: 'Email 1: Teach', timing: 'Day 1', purpose: 'Teach one useful thing that helps even a reader who never buys, and introduce the product lightly.' },
      { id: 'story', name: 'Email 2: Customer story', timing: 'Day 3', purpose: 'Share a real customer success story from the extra details. If none is given, leave a placeholder for it and say what the story should show.' },
      { id: 'offer', name: 'Email 3: Next step', timing: 'Day 6', purpose: 'Offer the next step from the extra details. If none is given, use the offer in the brief, or invite a reply.' },
    ],
    situation: `a person is interested but not ready to buy. Build their trust over three emails: teach something useful, share a real customer's story, then make an offer. Personal detail you may use: {{First_Name}}.`,
    classic: `Create a three-email educational sequence for the product in the brief, introducing how it helps, sharing customer success stories, and making an offer at the end.
This sequence will build trust with leads and guide them toward conversion by offering value along the way.`,
  },
  {
    id: 'email-high-intent',
    name: 'Showed interest, did not buy',
    about: 'For people who looked closely and left',
    inputs: [
      input('trigger', 'What the person did', 'e.g. Looked at the pricing page twice in 48 hours, then left', { required: true }),
      input('lowFrictionOffer', 'Easy next step you can really offer', 'e.g. A short quiz to find the right product'),
    ],
    emails: () => [
      { id: 'high-intent', name: 'High-intent email', timing: 'Within a day of the visit', purpose: 'Help them decide.' },
    ],
    situation: `a person did what the extra details describe and has not bought. Do not reveal that their visits were tracked.
Make the button the easy next step from the extra details. If none is given, invite a reply. Do not only send them back to the page they left. Personal detail you may use: {{First_Name}}.`,
    classic: `I need you to write a behavior-based trigger email for the product in the brief.
The Behavioral Trigger is in the extra details. The person did not check out.
Please write a highly personalized "High-Intent" trigger email that follows these constraints:
1. Subject Line: Avoid cheesy sales language. Use curiosity or a direct, helpful question.
2. Opening Hook: Acknowledge their interest subtly without sounding creepy or tracking them aggressively.
3. Core Offer: Introduce a low-friction value proposition. Use the easy next step from the extra details. If none is given, invite them to reply with a question.
4. Tone: Keep the brand tone, and be warm and helpful, not urgent or pushy.`,
  },
  {
    id: 'email-cart',
    name: 'Abandoned cart',
    about: 'For people who left at checkout',
    hasExample: true,
    tags: [NAME, CART],
    inputs: [
      input('abandonedAt', 'Where they stopped', 'e.g. At the final shipping step', { required: true }),
      input('realDeadline', 'Real deadline or stock limit, if there is one', 'Leave empty if there is none'),
    ],
    emails: () => [
      { id: 'cart-help', name: 'Email 1: Can we help?', timing: '1 hour after they leave', purpose: 'Focus on helpfulness and checking for technical issues.' },
      { id: 'cart-reminder', name: 'Email 2: Reminder', timing: '24 hours after they leave', purpose: 'Introduce a soft expiration risk, only if the brief or the extra details give a real one that applies. Also answer the worry most likely to have stopped them.' },
    ],
    situation: `a person put the product in their cart and left at the point given in the extra details. Personal details you may use: {{First_Name}} and {{Cart_Items_Summary}}.`,
    classic: `Write the copy for this behavioral trigger: Cart Abandonment.
The Behavioral Trigger: a person put the product in their cart, then left at the point given in the extra details.
Write a 2-email automated sequence for this trigger.
Format both emails with clear placeholders for personalization variables: {{First_Name}} and {{Cart_Items_Summary}}.`,
  },
  {
    id: 'email-promotion',
    name: 'Promotion',
    about: 'One email for a sale or offer',
    inputs: [
      input('occasion', 'Reason for the promotion', 'e.g. Festive season sale'),
      input('promotion', 'This promotion, if it differs from your brief', 'e.g. Buy 2, save ₹200, until 14 February'),
    ],
    emails: () => [
      { id: 'promotion', name: 'Promotion email', timing: 'When the promotion opens', purpose: 'Make the offer clear in the first lines, then give the reason to want the product.' },
    ],
    situation: `a promotion is opening for people on the email list.
If the extra details describe a promotion, use that one instead of the offer in the brief, and state its terms exactly. If no end date is given, do not suggest there is one. If there is no offer at all, lead with the product and its price, and say so in the weak spots. Personal detail you may use: {{First_Name}}.`,
    classic: `I need you to write a promotional email for the product in the brief.
If the extra details describe a promotion, use that one instead of the offer in the brief. State its terms exactly. If no end date is given, do not suggest there is one.
If there is no offer at all, lead with the product and its price, and say so in Weak Spots.`,
  },
  {
    id: 'email-reengagement',
    name: 'Win back',
    about: 'For people who stopped opening or buying',
    inputs: [
      input('inactive', 'How long they have been quiet', 'e.g. No opens or orders in 90 days'),
      input('news', 'What is new since then', 'e.g. A larger 100 ml size'),
    ],
    emails: () => [
      { id: 'check-in', name: 'Email 1: Check in', timing: 'When they go quiet', purpose: 'Give them one good reason to look again, without guilt.' },
      { id: 'stay-or-go', name: 'Email 2: Stay or go', timing: '7 days later, if they did not click', purpose: 'Ask plainly if they still want these emails, and make leaving easy.' },
    ],
    situation: `a subscriber or past customer has gone quiet. Acknowledge the silence lightly. Do not guilt them, and do not say what they opened or clicked. Personal detail you may use: {{First_Name}}.`,
    classic: `I need you to write a re-engagement email sequence for the product in the brief.
The Behavioral Trigger: a subscriber or past customer has gone quiet.
Acknowledge the silence lightly. Do not guilt them, and do not say what they opened or clicked.`,
  },
  {
    id: 'email-newsletter',
    name: 'Newsletter',
    about: 'One useful issue',
    inputs: [
      input('topic', 'What this issue is about', 'e.g. Three sunscreen mistakes on humid days', { required: true }),
      input('points', 'Points, news or links to include', 'Facts you add here can be used in the copy', { maxLength: 5000 }),
    ],
    emails: () => [
      { id: 'newsletter', name: 'Newsletter', timing: 'On your usual day', purpose: 'Be worth opening for its own sake. Mention the product once, where it fits.' },
    ],
    situation: `a regular newsletter issue for the readers in the brief, on the topic in the extra details.
Lead with something useful. Use two or three short sections, each with its own heading. Keep selling to one short mention. Personal detail you may use: {{First_Name}}.`,
    classic: `I need you to write one newsletter issue for the readers described in the brief, on the topic in the extra details.
Lead with something useful. Use two or three short sections, each with its own heading. Keep selling to one short mention.`,
  },
].map(({ situation, classic, ...kind }) => ({
  tags: [NAME],
  ...kind,
  styles: withStyles('a Senior Lifecycle Marketing Manager and Copywriter', (id) =>
    id === 'classic' ? `${classic}\n\n${CLASSIC}` : `Situation: ${situation}\n\n${id === 'doubts' ? DOUBTS : EDITED}`),
}));
