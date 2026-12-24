// Checks that run on every AI answer. The AI is asked to follow these rules too,
// but only code can be relied on to count characters.

// Google blocks ads over these limits.
// https://support.google.com/google-ads/answer/7684791
export const GOOGLE = {
  headline: { max: 30, minCount: 3, maxCount: 15 },
  description: { max: 90, minCount: 2, maxCount: 4 },
};

// Meta still runs longer text but hides it behind "See more", so these only give warnings.
// https://adsuploader.com/blog/meta-ad-copy-specs
export const META = { openingLine: 125, headline: 40 };

const DOUBLE_WIDTH = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF01-\uFF60]/u;

// Google counts Chinese, Japanese and Korean characters as two.
export function googleLength(text) {
  return [...text].reduce((total, char) => total + (DOUBLE_WIDTH.test(char) ? 2 : 1), 0);
}

const issue = (level, field, message) => ({ level, field, message });

function checkGoogleList(items, name, field, { max, minCount, maxCount }) {
  const issues = [];
  if (items.length < minCount || items.length > maxCount) {
    issues.push(
      issue('error', field, `Google needs ${minCount} to ${maxCount} ${name}s. There are ${items.length}.`),
    );
  }
  items.forEach((text, index) => {
    const length = googleLength(text);
    const label = `Google ${name} ${index + 1}`;
    if (!text.trim()) issues.push(issue('error', `${field}.${index}`, `${label} is empty.`));
    if (length > max) {
      issues.push(issue('error', `${field}.${index}`, `${label} is ${length} characters. The limit is ${max}.`));
    }
  });
  const seen = new Set();
  items.forEach((text, index) => {
    const key = text.trim().toLowerCase();
    if (key && seen.has(key)) {
      issues.push(issue('error', `${field}.${index}`, `Google ${name} ${index + 1} repeats another one.`));
    }
    seen.add(key);
  });
  return issues;
}

export function checkGoogleAds({ headlines, descriptions }) {
  return [
    ...checkGoogleList(headlines, 'headline', 'googleAds.headlines', GOOGLE.headline),
    ...checkGoogleList(descriptions, 'description', 'googleAds.descriptions', GOOGLE.description),
  ];
}

export const openingLine = (text) => text.trim().split('\n')[0];

export function checkMetaAds(ads) {
  const issues = [];
  for (const [angle, ad] of Object.entries(ads)) {
    const opening = [...openingLine(ad.primaryText)].length;
    if (opening > META.openingLine) {
      issues.push(
        issue(
          'warning',
          `metaAds.${angle}.primaryText`,
          `The opening line of the Meta ${angle} ad is ${opening} characters. Over ${META.openingLine} may be hidden.`,
        ),
      );
    }
    const headline = [...ad.headline].length;
    if (headline > META.headline) {
      issues.push(
        issue(
          'warning',
          `metaAds.${angle}.headline`,
          `Meta ${angle} headline is ${headline} characters. Over ${META.headline} may be cut off.`,
        ),
      );
    }
  }
  return issues;
}

// Figures that make a claim: percentages, multiples, money, counts of people or time,
// and any number of 100 or more. Years such as 2027 are left out.
const CLAIM =
  /[$£€₹]\s?(\d[\d,.]*)|(\d[\d,.]*)\s?(?:%|percent\b|x\b|×|\+|(?:(?!and |or |to )\w+ )?(?:customers?|users?|people|teams?|agencies|reviews?|stars?|hours?|minutes?|days?|weeks?|months?|years?)\b)|\b(?!20\d\d\b)(\d{1,3}(?:,\d{3})+|\d{3,})\b/gi;

const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');

const number = (text) => text.replace(/,/g, '').replace(/\.$/, '');

// Flags figures that were not in the request, because the AI may have made them up.
// This is a prompt for a human check. It can't catch invented claims without a number.
export function checkUnsupportedFigures(output, sourceText) {
  const known = new Set((sourceText.match(/\d[\d,.]*/g) ?? []).map(number));
  // "seven days" in the brief supports "7 days" in the copy.
  WORDS.forEach((word, value) => {
    if (new RegExp(`\\b${word}\\b`, 'i').test(sourceText)) known.add(String(value));
  });
  const issues = [];
  visitText(output, (text, field) => {
    for (const match of text.matchAll(CLAIM)) {
      if (!known.has(number(match[1] ?? match[2] ?? match[3]))) {
        issues.push(
          issue('warning', field, `"${match[0].trim()}" is not in your brief. Confirm it is true or remove it.`),
        );
      }
    }
  });
  return issues;
}

// Inboxes cut off long lines, most of all on phones, so these only give warnings.
export const EMAIL = { subject: 50, preview: 90 };

// Google shortens longer search listings to fit the screen.
export const SEARCH = { title: 60, description: 160 };

export const textLength = (text) => [...text].length;

const tooLong = (field, name, text, max, result) =>
  textLength(text) > max
    ? [issue('warning', field, `${name} is ${textLength(text)} characters. Over ${max} ${result}.`)]
    : [];

// `tags` are the personal details this kind of email may use, such as {{First_Name}}.
export function checkEmails(emails, tags) {
  const issues = [];
  emails.forEach((email, index) => {
    const at = (key) => `emails.${index}.${key}`;
    email.subjects.forEach((subject, i) => {
      const name = `${email.name}: subject ${'ABC'[i] ?? i + 1}`;
      if (!subject.trim()) issues.push(issue('error', at(`subjects.${i}`), `${name} is empty.`));
      issues.push(...tooLong(at(`subjects.${i}`), name, subject, EMAIL.subject, 'may be cut off on a phone'));
    });
    if (!email.subjects.length) issues.push(issue('error', at('subjects'), `${email.name} has no subject line. Generate again.`));
    if (!email.body.trim()) issues.push(issue('error', at('body'), `${email.name} has no text. Write it or generate again.`));
    issues.push(...tooLong(at('previewText'), `${email.name}: preview text`, email.previewText, EMAIL.preview, 'may be cut off'));

    for (const key of ['previewText', 'body', 'cta', ...email.subjects.map((_, i) => `subjects.${i}`)]) {
      const text = key.startsWith('subjects.') ? email.subjects[key.slice(9)] : email[key];
      for (const [tag] of text.matchAll(/\{\{[^}]*\}\}/g)) {
        if (!tags.includes(tag)) {
          issues.push(issue('warning', at(key), `${tag} is not a personal detail this email can fill in. Remove it, or set it up in your email tool.`));
        }
      }
    }
  });
  return issues;
}

export function checkLandingPage({ seo, hero, faq }) {
  const issues = [
    ...tooLong('seo.title', 'Search title', seo.title, SEARCH.title, 'may be cut off in Google'),
    ...tooLong('seo.description', 'Search description', seo.description, SEARCH.description, 'may be cut off in Google'),
  ];
  if (!hero.headline.trim()) issues.push(issue('error', 'hero.headline', 'The page has no headline.'));
  if (!hero.ctaButton.trim()) issues.push(issue('error', 'hero.ctaButton', 'The main button has no text.'));
  faq.forEach(({ question, answer }, i) => {
    if (question.trim() && !answer.trim()) issues.push(issue('error', `faq.${i}.answer`, `Question ${i + 1} has no answer.`));
  });
  return issues;
}

// Phrases that claim popularity, authority or scarcity. They are fine only if the brief says so.
const RISKY =
  /\b(?:customers? (?:love|say|swear)|loved by|trusted by|best[- ]sell(?:er|ing)|award[- ]winning|(?:clinically|dermatologically|scientifically) \w+|(?:doctor|dermatologist|expert)[- ](?:recommended|approved|tested)|guaranteed?|risk[- ]free|selling (?:out )?fast|(?:almost|nearly) (?:gone|sold out)|limited (?:stock|supply|quantit\w+)|while (?:stocks?|supplies) lasts?|#1|number one)\b|#1/gi;

export function checkRiskyClaims(output, sourceText) {
  const source = sourceText.toLowerCase();
  const issues = [];
  visitText(output, (text, field) => {
    for (const [phrase] of text.matchAll(RISKY)) {
      if (!source.includes(phrase.toLowerCase())) {
        issues.push(issue('warning', field, `"${phrase}" is a claim your brief doesn't support. Prove it or remove it.`));
      }
    }
  });
  return issues;
}

export function checkPlaceholders(output) {
  const issues = [];
  visitText(output, (text, field) => {
    for (const [placeholder] of text.matchAll(/\[ADD:[^\]]*\]/gi)) {
      issues.push(issue('todo', field, `Fill in ${placeholder} before you publish.`));
    }
  });
  return issues;
}

export const checkCampaign = (output) => [...checkGoogleAds(output.googleAds), ...checkMetaAds(output.metaAds)];

// Only copy that customers will see is checked for claims. Our notes to the marketer and the
// fixed email dates are not, because they are allowed to talk about missing proof.
export function checkClaims({ weakSpots, ...copy }, sourceText) {
  return [
    ...checkUnsupportedFigures(copy, sourceText),
    ...checkRiskyClaims(copy, sourceText),
    ...checkPlaceholders(copy),
  ];
}

const NOT_COPY = new Set(['date', 'purpose', 'name', 'id', 'timing']);

function visitText(value, visit, field = '') {
  if (typeof value === 'string') visit(value, field);
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (/^(emailOverview|emails)\b/.test(field) && NOT_COPY.has(key)) continue;
      visitText(child, visit, field ? `${field}.${key}` : key);
    }
  }
}
