// Turns the landing page copy into one HTML file, used for the preview and the download.
// Everything from the copy is escaped first, so text can never become code.

const escape = (text) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Gaps still to fill in are highlighted, and **double asterisks** become bold.
const inline = (text) =>
  escape(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[ADD:[^\]]*\]/gi, '<mark>$&</mark>');

const plain = (text) => text.replace(/\*\*(.+?)\*\*/g, '$1');

const paragraphs = (text) =>
  text
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((part) => `<p>${inline(part.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('\n');

// Only ordinary web, email and phone links, or a place on the same site.
export function safeLink(link) {
  const trimmed = link.trim();
  if (/^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(trimmed)) return trimmed;
  if (/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(trimmed)) return `https://${trimmed}`;
  return '';
}

// Where a user's own photo can replace a drawing.
export const PHOTO_SPOTS = [
  { id: 'product', name: 'Product', about: 'The main picture at the top' },
  { id: 'people', name: 'People', about: 'Someone using it' },
  { id: 'detail', name: 'Close-up', about: 'Texture or a detail' },
];

export const countGaps = (page) => (buildLandingHtml(page).match(/\[(?:ADD|PHOTO):/gi) ?? []).length;

const SIMPLE_CSS = `/* Change these to your brand's colours and font. */
:root { --ink: #1b1d22; --soft: #f3f4f6; --accent: #1f3fd6; --accent-text: #fff; --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; color: var(--ink); font: 18px/1.6 var(--font); }
section > div { max-width: 760px; margin: 0 auto; padding: 72px 24px; }
h1, h2, h3 { line-height: 1.15; text-wrap: balance; margin: 0 0 16px; }
h1 { font-size: clamp(36px, 6vw, 60px); letter-spacing: -.02em; }
h2 { font-size: clamp(27px, 4vw, 38px); letter-spacing: -.01em; }
h3 { font-size: 21px; }
p { margin: 0 0 16px; }
.brand { max-width: 760px; margin: 0 auto; padding: 22px 24px; font-weight: 700; }
.hero > div { padding-top: 40px; }
.hero p { font-size: 21px; }
.hero .small, .small { font-size: 15px; opacity: .8; }
.button { display: inline-block; margin: 12px 0; padding: 16px 30px; border-radius: 8px; background: var(--accent); color: var(--accent-text); font-weight: 700; text-decoration: none; }
.button:focus-visible, summary:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.problem, .proof, .faq { background: var(--soft); }
.benefits > div { max-width: 1080px; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr)); gap: 32px; }
section .own-photo { display: block; width: 100%; margin-top: 32px; border-radius: 12px; }
blockquote { margin: 16px 0 0; padding: 20px 24px; border-radius: 8px; background: #fff; }
details { border-bottom: 1px solid #d5d8de; padding: 16px 0; }
summary { cursor: pointer; font-weight: 700; }
details p { margin: 12px 0 0; }
.final { background: var(--ink); color: #fff; text-align: center; }
mark { background: #ffe27a; color: #1b1d22; }`;

const head = ({ seo, hero }, css) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(plain(seo.title || hero.headline))}</title>
<meta name="description" content="${escape(plain(seo.description))}">
<style>
${css}
</style>
</head>`;

// `photos` holds the user's own photos by spot, as data the page can carry inside itself.
export const buildLandingHtml = (page, photos = {}) =>
  page.designs?.[page.layout] ? buildDesigned(page, page.designs[page.layout], photos) : buildSimple(page, photos);

const photo = (image, alt) => `<img class="own-photo" src="${escape(image)}" alt="${escape(alt)}">`;

// Added after every design, so a long word or a wide drawing can't push the page sideways on a phone.
const FIT_CSS = `* { min-width: 0; }
svg { max-width: 100%; }
.own-photo { display: block; width: 100%; height: 100%; object-fit: cover; }
h1, h2, h3, p, li, a { overflow-wrap: break-word; }
html { overflow-x: clip; }`;

const EMPTY = '\u0000';

// Puts the copy into the design's slots. If a piece of copy was cleared, the elements that held
// only that piece go too, so no empty box is left behind.
function buildDesigned({ productName, output, link }, design, photos) {
  const value = (path) => path.split('.').reduce((part, key) => part?.[key], output);
  const slots = /\{\{([\w.]+)\}\}/g;
  const href = escape(safeLink(link) || '#');
  // Inside a tag, such as a drawing's label, copy must stay plain text.
  const inTag = (slot, path) => (path === 'link' ? href : escape(plain(path === 'productName' ? productName : String(value(path) ?? ''))));
  let html = design.html.replace(/<[^>]*>/g, (tag) => tag.replace(slots, inTag)).replace(slots, (slot, path) => {
    if (path === 'productName') return escape(productName);
    if (path.startsWith('photo.')) return `<!--${path}-->`;
    const text = value(path);
    if (typeof text !== 'string' || !text.trim()) return EMPTY;
    return /\.(?:subheadline|body|answer)$/.test(path) ? paragraphs(text) : inline(text.trim());
  });
  const hollow = new RegExp(`<([a-z][\\w-]*)\\b[^>]*>\\s*(?:${EMPTY}\\s*)+</\\1>`, 'gi');
  for (let before = ''; before !== html; ) {
    before = html;
    html = html.replace(hollow, EMPTY);
  }
  // Pictures go in last, so nothing inside them is ever read as a slot of the page's copy.
  html = html.replace(/<!--photo\.(\w+)-->/g, (_, spot) =>
    photos[spot] ? photo(photos[spot], spot === 'product' ? productName : '') : (design.drawings?.[spot] ?? '').replace(slots, inTag));
  return `${head(output, `${design.css}\n${FIT_CSS}`)}
<body>
${html.replaceAll(EMPTY, '')}
</body>
</html>
`;
}

function buildSimple({ productName, output, link }, photos) {
  const { hero, problem, solution, benefits, socialProof, offer, faq, finalCta } = output;
  const href = escape(safeLink(link) || '#');
  const button = (text) => (text.trim() ? `<a class="button" href="${href}">${inline(text)}</a>` : '');
  const list = (items, draw) => items.filter((item) => (item.question ?? item.heading ?? item).trim()).map(draw).join('\n');
  // An empty section is left out, so clearing its text removes it from the page.
  const section = (name, { heading, body = '' }, more = '') =>
    heading.trim() || body.trim() || more
      ? `<section class="${name}"><div>\n${heading.trim() ? `<h2>${inline(heading)}</h2>\n` : ''}${paragraphs(body)}\n${more}\n</div></section>`
      : '';

  return `${head(output, SIMPLE_CSS)}
<body>
<header class="brand">${escape(productName)}</header>
<main>
<section class="hero"><div>
<h1>${inline(hero.headline)}</h1>
${paragraphs(hero.subheadline)}
${button(hero.ctaButton)}
${hero.microcopy.trim() ? `<p class="small">${inline(hero.microcopy)}</p>` : ''}
${photos.product ? photo(photos.product, productName) : ''}
</div></section>
${section('problem', problem)}
${section('solution', solution, solution.bullets.some((text) => text.trim()) ? `<ul>\n${list(solution.bullets, (text) => `<li>${inline(text)}</li>`)}\n</ul>` : '')}
<section class="benefits"><div>
${list(benefits, ({ heading, body }) => `<article><h3>${inline(heading)}</h3>\n${paragraphs(body)}</article>`)}
</div></section>
${socialProof.testimonials.some((text) => text.trim()) ? section('proof', socialProof, list(socialProof.testimonials, (text) => `<blockquote>${inline(text)}</blockquote>`)) : ''}
${offer.heading.trim() || offer.body.trim() ? section('offer', offer, `${button(hero.ctaButton)}${offer.terms.trim() ? `\n<p class="small">${inline(offer.terms)}</p>` : ''}`) : ''}
${faq.some(({ question }) => question.trim()) ? section('faq', { heading: 'Questions and answers' }, list(faq, ({ question, answer }) => `<details><summary>${inline(question)}</summary>${paragraphs(answer)}</details>`)) : ''}
${section('final', finalCta, button(finalCta.ctaButton))}
</main>
</body>
</html>
`;
}
