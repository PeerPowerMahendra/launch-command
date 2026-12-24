import type { LandingPageOutput } from "./generators/schemas";
import { DEFAULT_PALETTE, type Palette } from "./palettes";

/**
 * Turn a landing_page generation into a complete, standalone webpage — styled
 * after Mahendra's reference template (warm light design, Inter-style type,
 * labeled photo slots, yellow [ADD:] gaps, near-black pill buttons, orange
 * offer band, deep-brown footer). This is the page a USER downloads for THEIR
 * product — it must read like a finished home page, not a text dump.
 *
 * Self-contained: inline CSS, system fonts, zero external requests. Photo
 * slots are honest labeled placeholders (real photos arrive via the upload
 * feature); [ADD: …] gaps render highlighted instead of being faked.
 */

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escape, then wrap [ADD: …] gaps in the template's yellow highlight. */
function hl(s: unknown): string {
  return esc(s).replace(/\[ADD:[^\]]*\]/g, (m) => `<mark class="gap">${m}</mark>`);
}

function photoSlot(label: string, cls = ""): string {
  return `<figure class="photo ${cls}" role="img" aria-label="${esc(label)} placeholder"><span>📷 ${esc(label)}</span></figure>`;
}

export function renderLandingHTML(raw: unknown, brandName?: string, palette: Palette = DEFAULT_PALETTE): string {
  const d = (raw ?? {}) as Partial<LandingPageOutput>;
  const hero = d.hero ?? ({} as NonNullable<LandingPageOutput["hero"]>);
  const solution = d.solution ?? ({} as NonNullable<LandingPageOutput["solution"]>);
  const finalCta = d.final_cta ?? ({} as NonNullable<LandingPageOutput["final_cta"]>);
  const benefits = Array.isArray(solution.bullet_benefits) ? solution.bullet_benefits : [];
  const faq = Array.isArray(d.faq) ? d.faq : [];

  const brand = (brandName || "").trim() || "Your Brand";
  const heroCta = hero.cta_text || "Get started";
  const finalCtaText = finalCta.cta_text || heroCta;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(brand)}${hero.h1 ? " — " + esc(hero.h1) : ""}</title>
<style>
  :root{
    --ink:${palette.ink}; --muted:${palette.muted}; --line:${palette.line}; --soft:${palette.soft}; --paper:${palette.paper};
    --action:${palette.action}; --action-ink:${palette.actionInk}; --band:${palette.band}; --band-ink:${palette.bandInk};
    --footer:${palette.footer}; --footer-ink:${palette.footerInk}; --photo-a:${palette.photoA}; --photo-b:${palette.photoB};
    --gap:#fff0bd;
  }
  *{box-sizing:border-box;margin:0}
  body{font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;
    background:var(--paper);color:var(--ink);line-height:1.6;font-size:17px;-webkit-font-smoothing:antialiased}
  .wrap{max-width:1060px;margin:0 auto;padding:0 28px}
  mark.gap{background:var(--gap);padding:1px 6px;border-radius:5px;font-style:normal;color:var(--ink)}
  .btn{display:inline-block;background:var(--action);color:var(--action-ink);border-radius:999px;padding:14px 28px;
    font-weight:700;font-size:16px;text-decoration:none;min-height:48px;border:none;cursor:pointer}
  .btn:active{transform:scale(.98)}
  .btn.light{background:var(--footer-ink);color:var(--footer)}
  .photo{display:flex;align-items:center;justify-content:center;background:
    linear-gradient(135deg,var(--photo-a),var(--photo-b));border:2px dashed var(--muted);
    border-radius:18px;color:var(--ink);font-size:14px;font-weight:600;min-height:260px;text-align:center;padding:24px}
  nav{display:flex;align-items:center;justify-content:space-between;padding:22px 0}
  nav .brand{font-weight:800;font-size:19px;letter-spacing:-.01em}
  nav .btn{padding:10px 20px;min-height:0;font-size:14px}
  .hero{display:grid;grid-template-columns:1.1fr .9fr;gap:56px;align-items:center;padding-top:80px;padding-bottom:96px}
  .hero h1{font-size:clamp(34px,5.4vw,56px);line-height:1.06;letter-spacing:-.03em;font-weight:800;text-wrap:balance}
  .hero p.sub{margin:20px 0 32px;font-size:19px;color:var(--muted);max-width:50ch}
  .hero .micro{margin-top:14px;font-size:14px;color:var(--muted)}
  .band{background:var(--soft);padding:80px 0}
  .eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;color:var(--action);margin-bottom:14px}
  h2{font-size:clamp(24px,3.4vw,34px);letter-spacing:-.02em;line-height:1.15;font-weight:800;text-wrap:balance}
  .problem p{max-width:62ch;margin-top:18px;font-size:18px;color:var(--muted)}
  .solution{padding-top:88px;padding-bottom:88px}
  .solution .grid{display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:center;margin-top:28px}
  .solution p.intro{font-size:18px;color:var(--muted);margin:18px 0 28px;max-width:54ch}
  ul.benefits{list-style:none;padding:0;display:grid;gap:18px}
  ul.benefits li{padding-left:34px;position:relative;font-size:17px}
  ul.benefits li::before{content:"✓";position:absolute;left:0;top:0;width:24px;height:24px;border-radius:50%;
    background:var(--band);color:var(--band-ink);font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center}
  .offer{background:var(--band);padding:88px 0}
  .offer .inner{display:grid;grid-template-columns:1.2fr .8fr;gap:56px;align-items:center}
  .offer h2,.offer p{color:var(--band-ink)}
  .offer p{font-size:18px;margin:16px 0 32px;font-weight:500}
  .offer .btn{background:var(--band-ink);color:var(--band)}
  .proof{padding-top:88px;padding-bottom:88px;text-align:center}
  .proof blockquote{font-size:21px;max-width:56ch;margin:22px auto 0;font-weight:500;line-height:1.55}
  .faq{background:var(--soft);padding:88px 0}
  .faq details{background:#fff;border:1px solid var(--line);border-radius:14px;padding:22px 26px;margin-top:14px}
  .faq summary{font-weight:700;cursor:pointer;font-size:17px;padding:2px 0}
  .faq details p{margin-top:14px;color:var(--muted);max-width:60ch}
  .cta{background:var(--footer);color:var(--footer-ink);padding:104px 0;text-align:center}
  .cta h2{color:var(--footer-ink);max-width:24ch;margin:0 auto 34px}
  footer{background:var(--footer);color:var(--footer-ink);padding:34px 0 38px;border-top:1px solid color-mix(in srgb,var(--footer-ink) 20%,transparent);opacity:.98;font-size:14px}
  footer .wrap{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
  @media (max-width:760px){
    .wrap{padding:0 22px}
    .hero,.solution .grid,.offer .inner{grid-template-columns:1fr}
    .hero{padding-top:48px;padding-bottom:56px;gap:36px}
    .band,.offer,.faq{padding:56px 0}
    .solution,.proof{padding-top:56px;padding-bottom:56px}
    .cta{padding:72px 0}
    .photo{min-height:190px}
  }
  @media (prefers-reduced-motion: reduce){*{transition:none!important}}
</style>
</head>
<body>
<header class="wrap"><nav>
  <span class="brand">${esc(brand)}</span>
  <a class="btn" href="#cta">${esc(heroCta)}</a>
</nav></header>

<section class="wrap hero">
  <div>
    <h1>${hl(hero.h1 || `Meet ${brand}`)}</h1>
    <p class="sub">${hl(hero.subheadline || "")}</p>
    <a class="btn" href="#cta">${esc(heroCta)}</a>
    ${hero.microcopy ? `<p class="micro">${hl(hero.microcopy)}</p>` : ""}
  </div>
  ${photoSlot("Add your product photo here — the hero shot")}
</section>

${d.problem ? `<section class="band problem"><div class="wrap">
  <p class="eyebrow">The problem</p>
  <h2>Sound familiar?</h2>
  <p>${hl(d.problem)}</p>
</div></section>` : ""}

<section class="wrap solution">
  <p class="eyebrow">The fix</p>
  <h2>${esc(brand)}</h2>
  ${solution.intro ? `<p class="intro">${hl(solution.intro)}</p>` : ""}
  <div class="grid">
    <ul class="benefits">${benefits.map((b) => `<li>${hl(b)}</li>`).join("")}</ul>
    ${photoSlot("Add a photo of the product in use", "")}
  </div>
</section>

${d.offer ? `<section class="offer"><div class="wrap inner">
  <div>
    <h2>The launch offer</h2>
    <p>${hl(d.offer)}</p>
    <a class="btn" href="#cta">${esc(finalCtaText)}</a>
  </div>
  ${photoSlot("Add an offer / lifestyle photo")}
</div></section>` : ""}

${d.social_proof_placeholder ? `<section class="wrap proof">
  <p class="eyebrow">What customers say</p>
  <blockquote>${hl(d.social_proof_placeholder)}</blockquote>
</section>` : ""}

${faq.length ? `<section class="faq"><div class="wrap">
  <p class="eyebrow">Questions</p>
  <h2>Before you decide</h2>
  ${faq.map((f) => `<details><summary>${hl(f.q)}</summary><p>${hl(f.a)}</p></details>`).join("")}
</div></section>` : ""}

<section class="cta" id="cta">
  <div class="wrap">
    <h2>${hl(finalCta.headline || `Try ${brand} today`)}</h2>
    <a class="btn light" href="#">${esc(finalCtaText)}</a>
  </div>
</section>

<footer><div class="wrap">
  <span>${esc(brand)}</span>
  <span>Built with Launch Command — replace photo placeholders and yellow gaps before publishing.</span>
</div></footer>
</body>
</html>`;
}
