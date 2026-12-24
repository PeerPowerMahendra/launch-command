// The live previews beside the campaign brief: a Meta ad, a Google ad, an email and a landing page.
// Before GENERATE they show drafts made from the brief, and afterwards the finished copy.
import { GOOGLE, META, openingLine } from '/checks.js';
import { SAMPLE_PICTURES, picture, tintOf } from '/photos.js';
import { $, el, longDate, switcher } from '/ui.js';

const VIEWS = [['all', 'Everything'], ['meta', 'Meta ad'], ['google', 'Google ad'], ['email', 'Email'], ['page', 'Landing page']];
const ANGLES = [['hook', 'Hook'], ['story', 'Story'], ['offer', 'Offer']];
const words = (text) => (text ?? '').replace(/\*\*(.+?)\*\*/g, '$1').trim();
// Shortens at the end of a word where it can.
function cut(text, max) {
  const letters = [...text];
  if (letters.length <= max) return text;
  const short = letters.slice(0, max - 1).join('');
  const space = short.lastIndexOf(' ');
  return `${(space > max / 2 ? short.slice(0, space) : short).replace(/[\s.,;:]+$/, '')}…`;
}

const icon = (path, label) => {
  const holder = el('span', { class: 'icon', 'aria-hidden': 'true' });
  holder.innerHTML = `<svg viewBox="0 0 24 24"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return label ? [holder, el('span', { class: 'sr' }, label)] : [holder];
};

// `newAds(part)` opens the "generate new" box for 'meta-ads' or 'google-ads'.
export function createStage(root, { newAds }) {
  let state = { brief: null, work: null, page: null, photo: '', sample: false };
  let view = 'all';
  let angle = 0;
  let typing;
  let tinted = '';
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- The parts that change ----------

  const text = Object.fromEntries(
    ['brand', 'metaText', 'metaTitle', 'metaButton', 'googleTitle', 'googleText', 'from', 'subject', 'preview', 'mailBody', 'site', 'pageTitle', 'pageText', 'pageButton', 'offer', 'offerButton']
      .map((name) => [name, el('span', { class: `t-${name}` })]),
  );
  const photos = { meta: el('div', { class: 'pic' }), email: el('div', { class: 'pic' }), page: el('div', { class: 'pic' }) };
  const initial = el('i', { 'aria-hidden': 'true' });
  const draftMark = el('span', { class: 'mark', hidden: true }, 'Draft');

  const show = (next) => {
    view = next;
    scene.className = `scene see-${view}`;
    [...views.children].forEach((button, i) => button.setAttribute('aria-pressed', String(VIEWS[i][0] === view)));
    drawFoot();
  };
  const preview = (name, className, label, ...children) =>
    el('article', { class: `pc ${className}` }, ...children,
      el('button', { type: 'button', class: 'hit', 'aria-label': `Zoom the ${label}`, onclick: () => show(view === name ? 'all' : name) }));

  const scene = el('div', { class: 'scene see-all' },
    preview('page', 'web', 'landing page',
      el('div', { class: 'chrome' }, el('i'), el('i'), el('i'), el('span', {}, 'yourwebsite.com'), draftMark),
      el('div', { class: 'site' },
        el('div', { class: 'hero' }, photos.page, el('b', { class: 'site-name' }, text.site), el('div', { class: 'hero-text' }, el('h3', {}, text.pageTitle), el('p', {}, text.pageText), el('span', { class: 'buy' }, text.pageButton))),
        el('div', { class: 'site-end' }, el('h4', {}, text.offer), el('span', { class: 'buy dark' }, text.offerButton)))),
    preview('meta', 'phone', 'Meta ad',
      el('div', { class: 'who' }, initial, el('div', {}, el('b', {}, text.brand), el('small', {}, 'Sponsored'))),
      el('p', {}, text.metaText), photos.meta,
      el('div', { class: 'ad-foot' }, el('b', {}, text.metaTitle), el('em', {}, text.metaButton)),
      el('div', { class: 'acts' }, ...icon('M12 20S4 15 4 9a4.3 4.3 0 0 1 8-2 4.3 4.3 0 0 1 8 2c0 6-8 11-8 11z'), ...icon('M4 5h16v11h-9l-4 4v-4H4z'))),
    preview('google', 'search', 'Google ad',
      el('small', {}, el('strong', {}, 'Sponsored'), ' · yourwebsite.com'), el('h4', {}, text.googleTitle), el('p', {}, text.googleText)),
    preview('email', 'mail', 'email',
      el('div', { class: 'mail-top' }, photos.email, el('div', {}, el('small', {}, text.from), el('h4', {}, text.subject), el('p', {}, text.preview))),
      el('p', { class: 'mail-body' }, text.mailBody)));

  const views = switcher('Previews', VIEWS, view, show);
  views.classList.add('seg');
  const foot = el('div', { class: 'stage-foot' });
  root.replaceChildren(views, el('div', { class: 'fit' }, scene), foot);

  // ---------- What to show ----------

  function drafts(brief) {
    const { product, dates } = brief;
    const name = words(product.name) || 'Your product';
    const edge = words(product.mechanism) || 'What makes your product different appears here.';
    return {
      metaText: cut(openingLine(edge), META.openingLine), metaTitle: cut(name, META.headline), metaButton: 'Shop now',
      googleTitle: `${cut(name, GOOGLE.headline.max)} | ${cut(words(product.category) || 'Your category', GOOGLE.headline.max)}`,
      googleText: cut(edge, GOOGLE.description.max),
      subject: dates.launch ? `${name} launches ${longDate(dates.launch)}` : `Meet ${name}`,
      preview: words(product.offer) || 'Your offer', mailBody: words(product.problem) || 'The problem your product solves',
      pageTitle: name, pageText: cut(edge, 160), pageButton: 'Shop now',
    };
  }

  function content() {
    const { brief, work, page } = state;
    const draft = drafts(brief);
    const name = words(work?.productName ?? brief.product.name) || 'Your brand';
    const shared = { brand: name, site: cut(name, 32), from: `${name}, to you`, offer: cut(words(brief.product.offer) || 'Your offer', 90) };
    const site = page
      ? { pageTitle: words(page.hero.headline), pageText: cut(words(page.hero.subheadline), 170), pageButton: words(page.hero.ctaButton) }
      : {};
    if (!work) return { ...draft, ...shared, ...site };
    if (!words(brief.product.offer)) shared.offer = `Meet ${name}`;
    const ad = work.output.metaAds[ANGLES[angle][0]];
    const { headlines, descriptions } = work.output.googleAds;
    const email = work.output.emailOverview[angle % work.output.emailOverview.length];
    const opening = words(openingLine(ad.primaryText));
    const more = words(ad.primaryText).length > opening.length || opening.length > META.openingLine;
    return {
      ...draft, ...shared, ...site,
      metaText: more ? `${cut(opening, META.openingLine).replace(/[.…]+$/, '')}… See more` : opening,
      metaTitle: words(ad.headline), metaButton: words(ad.cta),
      googleTitle: [0, 1].map((i) => words(headlines[(angle * 2 + i) % headlines.length])).join(' | '),
      googleText: words(descriptions[angle % descriptions.length]),
      ...(email && { subject: words(email.subjectIdea), preview: email.name, mailBody: words(email.summary) }),
    };
  }

  // ---------- Drawing ----------

  function write(share = 1) {
    const now = content();
    now.offerButton = now.pageButton;
    for (const [name, node] of Object.entries(text)) {
      const letters = [...(now[name] ?? '')];
      node.textContent = letters.slice(0, Math.ceil(letters.length * share)).join('') || '\u00a0';
    }
    initial.textContent = [...now.brand][0]?.toUpperCase() ?? '';
  }

  // Finished copy types itself in, unless the user has asked their computer for less motion.
  function type() {
    clearInterval(typing);
    if (still.matches) return write();
    let share = 0;
    write(share);
    typing = setInterval(() => {
      share = Math.min(1, share + 0.04);
      write(share);
      if (share === 1) clearInterval(typing);
    }, 40);
  }

  function drawPhotos() {
    const { photo, sample } = state;
    const example = sample && !photo;
    const name = ANGLES[angle][0];
    const wanted = {
      meta: example ? SAMPLE_PICTURES[name] : photo,
      email: example ? SAMPLE_PICTURES[ANGLES[(angle + 1) % 3][0]] : photo,
      page: example ? SAMPLE_PICTURES.wide : photo,
    };
    for (const [place, src] of Object.entries(wanted)) {
      if (photos[place].dataset.src === (src || 'none')) continue;
      photos[place].dataset.src = src || 'none';
      photos[place].replaceChildren(picture(src));
    }
    scene.dataset.sample = String(example);
    if (tinted === photo) return;
    tinted = photo;
    scene.style.removeProperty('--tint');
    if (photo) tintOf(photo).then((tint) => tinted === photo && scene.style.setProperty('--tint', tint)).catch(() => {});
  }

  function turn(step) {
    angle = (angle + step + ANGLES.length) % ANGLES.length;
    drawPhotos();
    drawFoot();
    type();
  }

  function drawFoot() {
    const { work, page } = state;
    draftMark.hidden = !work || Boolean(page);
    if (!work) {
      foot.replaceChildren(el('p', {}, 'These are drafts from your brief. They change as you type, and GENERATE writes the real copy.'));
      return;
    }
    const link = (href, label) => el('a', { href, class: 'button' }, label);
    const again = (part, label) => el('button', { type: 'button', onclick: () => newAds(part) }, label);
    const actions = {
      all: again('meta-ads', 'Generate new Meta ads'),
      meta: again('meta-ads', 'Generate new Meta ads'),
      google: again('google-ads', 'Generate new Google ads'),
      email: link('/emails', 'Write the full emails'),
      page: link('/landing', page ? 'Open your landing page' : 'Make this landing page'),
    };
    foot.replaceChildren(
      el('div', { class: 'turn', role: 'group', 'aria-label': 'Version' },
        el('button', { type: 'button', onclick: () => turn(-1) }, ...icon('M14 6l-6 6 6 6', 'Previous version')),
        el('span', { role: 'status' }, `${ANGLES[angle][1]}, ${angle + 1} of 3`),
        el('button', { type: 'button', onclick: () => turn(1) }, ...icon('M10 6l6 6-6 6', 'Next version'))),
      actions[view]);
  }

  return {
    // `typed` makes the new copy type itself in.
    update(changes, typed = false) {
      clearInterval(typing);
      state = { ...state, ...changes };
      if (!state.brief) return;
      drawPhotos();
      drawFoot();
      if (typed) type();
      else write();
    },
    // On a phone the previews sit below the form, so bring them into view.
    reveal() {
      if (root.getBoundingClientRect().top > innerHeight / 2) root.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
    },
  };
}
