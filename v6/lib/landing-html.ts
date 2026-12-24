import type { LandingPageOutput } from "./generators/schemas";

/**
 * Turn a landing_page generation into a complete, standalone HTML document —
 * a real, styled webpage you can preview, open, or download. Self-contained
 * (inline CSS, system fonts, no external requests), responsive, and defensive
 * about missing fields so it renders whether the source is the AI, the demo,
 * or a partial object.
 */

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderLandingHTML(raw: unknown, brandName?: string): string {
  const d = (raw ?? {}) as Partial<LandingPageOutput>;
  const hero = d.hero ?? ({} as NonNullable<LandingPageOutput["hero"]>);
  const solution = d.solution ?? ({} as NonNullable<LandingPageOutput["solution"]>);
  const finalCta = d.final_cta ?? ({} as NonNullable<LandingPageOutput["final_cta"]>);
  const benefits = Array.isArray(solution.bullet_benefits) ? solution.bullet_benefits : [];
  const faq = Array.isArray(d.faq) ? d.faq : [];

  const brand = (brandName || "").trim() || "Your Brand";
  const heroCta = hero.cta_text || "Get started";
  const finalCtaText = finalCta.cta_text || heroCta;
  const pageTitle = hero.h1 || `${brand} — Landing Page`;

  const benefitsHTML = benefits
    .map(
      (b) => `        <li>
          <span class="check" aria-hidden="true">✓</span>
          <span>${esc(b)}</span>
        </li>`
    )
    .join("\n");

  const faqHTML = faq
    .map(
      (f) => `      <details>
        <summary>${esc(f?.q)}</summary>
        <p>${esc(f?.a)}</p>
      </details>`
    )
    .join("\n");

  const offerBand = d.offer
    ? `  <section class="offer">
    <div class="wrap">
      <p class="offer-badge">Launch offer</p>
      <p class="offer-text">${esc(d.offer)}</p>
      <a class="btn btn-light" href="#cta">${esc(heroCta)}</a>
    </div>
  </section>`
    : "";

  const proofBand = d.social_proof_placeholder
    ? `  <section class="proof">
    <div class="wrap">
      <p class="quote">${esc(d.social_proof_placeholder)}</p>
    </div>
  </section>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<style>
  :root{
    --ink:#0f172a; --muted:#475569; --line:#e2e8f0; --bg:#ffffff; --soft:#f8fafc;
    --accent:#4f46e5; --accent-2:#7c3aed; --accent-ink:#ffffff;
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html{scroll-behavior:smooth}
  body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:var(--bg);line-height:1.6;-webkit-font-smoothing:antialiased}
  .wrap{max-width:1080px;margin:0 auto;padding:0 24px}
  a{color:inherit;text-decoration:none}
  .btn{display:inline-block;padding:14px 28px;border-radius:12px;font-weight:600;font-size:16px;transition:transform .15s ease,box-shadow .15s ease;cursor:pointer}
  .btn-primary{background:linear-gradient(135deg,var(--accent),var(--accent-2));color:var(--accent-ink);box-shadow:0 10px 30px rgba(79,70,229,.35)}
  .btn-primary:hover{transform:translateY(-2px);box-shadow:0 16px 40px rgba(79,70,229,.45)}
  .btn-light{background:#fff;color:var(--accent)}
  .btn-light:hover{transform:translateY(-2px)}

  /* nav */
  nav{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.85);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
  nav .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}
  .brand{font-weight:800;font-size:18px;letter-spacing:-.02em}
  .brand .dot{color:var(--accent)}
  nav .btn{padding:10px 18px;font-size:14px}

  /* hero */
  .hero{position:relative;overflow:hidden;text-align:center;padding:96px 0 88px;background:radial-gradient(1200px 500px at 50% -10%,rgba(124,58,237,.12),transparent 60%),var(--soft)}
  .hero h1{font-size:clamp(34px,5.5vw,60px);line-height:1.08;letter-spacing:-.03em;max-width:16ch;margin:0 auto 20px}
  .hero p.sub{font-size:clamp(17px,2.2vw,21px);color:var(--muted);max-width:56ch;margin:0 auto 32px}
  .hero .micro{margin-top:14px;font-size:13px;color:var(--muted)}

  /* sections */
  section.block{padding:76px 0}
  .eyebrow{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);margin-bottom:14px}
  h2{font-size:clamp(26px,3.5vw,38px);line-height:1.15;letter-spacing:-.02em;max-width:22ch}
  .lead{font-size:18px;color:var(--muted);max-width:60ch;margin-top:16px}
  .problem{background:var(--soft)}
  .problem p.big{font-size:clamp(20px,2.6vw,26px);max-width:44ch;line-height:1.4}

  ul.benefits{list-style:none;display:grid;gap:16px;margin-top:28px;max-width:640px}
  ul.benefits li{display:flex;gap:14px;align-items:flex-start;font-size:17px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px 20px}
  .check{flex:0 0 26px;height:26px;border-radius:50%;background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#fff;display:grid;place-items:center;font-size:14px;font-weight:700}

  /* proof */
  .proof{background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#fff;text-align:center;padding:64px 0}
  .proof .quote{font-size:clamp(20px,3vw,28px);font-weight:600;max-width:40ch;margin:0 auto;line-height:1.35}

  /* offer */
  .offer{padding:56px 0}
  .offer .wrap{text-align:center;border:2px dashed var(--accent);border-radius:20px;padding:40px 24px;background:var(--soft)}
  .offer-badge{font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);margin-bottom:10px}
  .offer-text{font-size:clamp(20px,2.8vw,26px);font-weight:700;margin-bottom:22px}

  /* faq */
  .faq{background:var(--soft)}
  details{background:#fff;border:1px solid var(--line);border-radius:12px;padding:0;margin-top:12px;max-width:760px;overflow:hidden}
  summary{list-style:none;cursor:pointer;padding:18px 20px;font-weight:600;font-size:17px;display:flex;justify-content:space-between;align-items:center}
  summary::-webkit-details-marker{display:none}
  summary::after{content:"+";color:var(--accent);font-size:22px;font-weight:400;margin-left:16px}
  details[open] summary::after{content:"–"}
  details p{padding:0 20px 20px;color:var(--muted)}

  /* final cta */
  .cta{text-align:center;padding:96px 0;background:radial-gradient(900px 400px at 50% 120%,rgba(124,58,237,.14),transparent 60%)}
  .cta h2{margin:0 auto 28px}

  footer{border-top:1px solid var(--line);padding:32px 0;color:var(--muted);font-size:14px;text-align:center}
</style>
</head>
<body>
  <nav>
    <div class="wrap">
      <div class="brand">${esc(brand)}<span class="dot">.</span></div>
      <a class="btn btn-primary" href="#cta">${esc(heroCta)}</a>
    </div>
  </nav>

  <header class="hero">
    <div class="wrap">
      <h1>${esc(hero.h1 || "A headline that leads with the benefit")}</h1>
      <p class="sub">${esc(hero.subheadline || "")}</p>
      <a class="btn btn-primary" href="#cta">${esc(heroCta)}</a>
      ${hero.microcopy ? `<p class="micro">${esc(hero.microcopy)}</p>` : ""}
    </div>
  </header>

  <section class="block problem">
    <div class="wrap">
      <p class="eyebrow">The problem</p>
      <p class="big">${esc(d.problem || "")}</p>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <p class="eyebrow">The solution</p>
      <h2>${esc(solution.intro || "")}</h2>
      <ul class="benefits">
${benefitsHTML}
      </ul>
    </div>
  </section>

${proofBand}

${offerBand}

  <section class="block faq">
    <div class="wrap">
      <p class="eyebrow">Questions</p>
      <h2>Everything you might be wondering</h2>
${faqHTML}
    </div>
  </section>

  <section class="cta" id="cta">
    <div class="wrap">
      <h2>${esc(finalCta.headline || "Ready to get started?")}</h2>
      <a class="btn btn-primary" href="#">${esc(finalCtaText)}</a>
    </div>
  </section>

  <footer>
    <div class="wrap">© ${esc(brand)}. Built with Launch Command.</div>
  </footer>
</body>
</html>`;
}
