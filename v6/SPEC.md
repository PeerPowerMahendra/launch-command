# Launch Command V6 — the V4 × V5 merge

**LIVE (test):** https://launch-command-v6.vercel.app (Vercel project `launch-command-v6`; key in env; no auth yet — URL spends tokens). Full everything-generation ≈ 58K tokens ≈ $0.69. **Status:** Phase A built + reviewed 2026-12-22. Module rail, editable previews + counters, localStorage autosave (with unmount/pagehide flush), loading narrative, honesty pass. Build green; real e2e verified (2 ad sets, all limits respected, 140s local engine). Senior-dev + designer review agents ran; all HIGH and most MEDIUM findings fixed same day (innerText commits preserve line breaks; Escape reverts; per-asset demo flags; zod-validated localStorage load; save-failure surfaced; loadExample confirm-guard; placeholder CSS; aria labels on all editables; contrast fix #5C6274→#7A8197; mobile bottom bar). Known accepted LOWs: regeneration resets ad selection to all; demo data ignores ad_set_count/email_count. **Local testing only — do NOT deploy** (Mahendra, 2026-12-21). Run: `npm run dev -- -p 3006`.
This folder is a copy of v5 (chassis) that will become the merged app. v5 stays live and untouched.

## Dec 24 — "EVERYTHING" directive
Mahendra (2026-12-24): adopt EVERYTHING from the downloaded parallel project — website template (warm-light theme),
blind-test-winning prompts (3 styles: doubts/edited/classic), checks engine, code-owned schedule, repair loop,
organic social module, test suite, UI patterns. Theme = LIGHT (website palette) everywhere. Full plan: docs/UPGRADES.md.
Implemented this day: engine (prompt-shared/schedule/checks/repair/3-style route+issues), light theme flip,
3-style compare UI + issues panel + weak spots + launch board + date fields; agents: website port, social module, tests.

## Decisions (from Mahendra)
1. **Meta deploy = pilot accounts.** No OAuth in V1. Ad-account token lives server-side in env (`META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`, `META_PAGE_ID`); never sent to the browser. Server-enforced daily-budget ceiling.
2. **Sign-in required at deploy** (Supabase magic link). Anonymous users get demo mode; real generation + saving + deploy need sign-in.
3. Cut list: pending final confirmation (explained to Mahendra in plain terms).
4. **No deployment.** V6 runs locally (use port 3006: `npm run dev -- -p 3006`; 3000 is another app, 3005 is v5).

## The product: one campaign, three stages (Brief → Review → Launch)
IA: numbered module rail — navigation, NOT a locked wizard:
- **00 Brief** — v5 brief form + example briefs + Meta ad-set count (1–5, from V4).
- **01 Strategy** — persona + positioning, editable.
- **02 Ads** — Meta tab: ad-set cards, each ad rendered as an in-feed Meta preview, inline-editable with live char counters (primary 125 / headline 40 / description 30); checkbox per ad for launch selection. Google tab: SERP preview with Shuffle (30-char headlines ×12, 90-char descriptions ×4).
- **03 Landing page** — keep v5's LandingPreview (iframe + HTML download/copy) unchanged.
- **04 Emails** — timeline with A/B subjects, per-email copy buttons.
- **05 Launch** — connect card (live `verifyAccount`: name/ID/currency; locked "Connect Meta first" otherwise) → selected ads + daily budget → **preflight sheet** → create PAUSED campaign → success card + "Open in Ads Manager ↗" deep link → launch history.
- Persistent bottom bar: asset count · "Saved ✓" autosave pip · Export (Markdown) · Deploy to Meta (paused).

## Preflight sheet (new — the trust moment)
Shows: verified ad account, Facebook page, **destination URL (required)**, **ad image (OG auto-pull from destination URL, replaceable per ad)**, structure (1 campaign · N ad sets · M ads), daily budget + ceiling, and the sentence: "Everything is created PAUSED. Nothing spends until you switch it on in Ads Manager." Server-side char-limit validation happens here (don't let Meta reject copy after the fact).

## Meta deploy implementation notes
- Port root `meta-ads.js` (Graph API v23.0) into Next API routes. Keep: PAUSED at campaign/adset/ad level, CTA_MAP, ads_manager_url return, verbatim Meta error surfacing.
- **Fix V4 bug:** create ONE Meta ad set PER generated ad set with its own targeting (V4 flattened everything into one hardcoded `{geo:IN, facebook-only}` set — meta-ads.js:85-94).
- **New:** delete-on-failure cleanup — if creation dies midway, delete the partial campaign so the user's ad account never holds debris. Idempotency key per deploy.
- Env vars documented in .env.example; `metaConfigured()` gate; never silent-simulate.

## Known bugs to fix while merging (from the audits)
- v5 `setActive` doesn't clear `output` → stale campaign JSON renders through `renderLandingHTML` (app/app/page.tsx ~111, 296–307).
- "Editable output" claims on landing/FAQ are false today — merge makes them true.
- Fabricated "12,000+ campaigns" hero stat; "60 seconds" claim vs real 60–120s; de-jargon ("Google search ad," not "RSA").
- GeistMono font file exists but is never loaded; mono labels fall back to system.
- No mobile nav on landing; generator pills lack tablist a11y; framer variants ignore reduced motion.

## Loading narrative (replaces bare spinner)
Skeletons in final layout + rotating phase labels + mm:ss elapsed + "usually 1–2 minutes · safe to keep this tab open"; on failure keep old content and badge it "Stale" (V4 semantics), never blank.

## Cut from V1 (pending Mahendra's confirmation)
Simulated Google/TikTok launch pipelines · simulated analytics/ROAS · KPI targets module · distribution log · V2 kanban · OAuth (pilot accounts instead). Google/TikTok remain as copy output + export.

## Phases
- **A — merged workspace:** rail + one campaign object, platform previews, inline edit + counters, save-on-blur to Supabase + history, loading narrative, bug fixes, honesty pass.
- **B — Meta deploy end-to-end:** routes, auth gate, connect/verify, preflight, per-set targeting, cleanup, success + history.
- **C — export & polish:** markdown export, per-asset copy, mobile, a11y, stale badges, live usage meter.
- **D — later:** OAuth + Meta app review, Stripe, Google Ads API, TikTok, hosted landing pages.

## References
- Full design proposal (wordy version): `docs/merge-proposal.html` — also at https://claude.ai/code/artifact/21ff5291-2985-4e9e-9fa4-c89db4f62847
- Clickable UI preview artifact: see MEMORY / conversation of 2026-12-21.
- V4 source of ported patterns: `../public/v4/` (app.js, launch.js), `../meta-ads.js`, `../routes-v4.js`.
