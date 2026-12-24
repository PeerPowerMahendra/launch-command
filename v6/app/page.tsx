import Link from "next/link";
import { SiteNav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import { AdAngles } from "@/components/landing/ad-angles";
import { CounterDemo } from "@/components/landing/counter-demo";
import { ScheduleDemo } from "@/components/landing/schedule-demo";
import { Faq } from "@/components/landing/faq";

/* Marketing site ported from the approved template: light, warm, Inter,
   plain honest language. One scrolling page with anchor sections. */

const BAND = "px-[max(5vw,18px)] py-[clamp(52px,7.5vw,112px)]";
const WRAP = "mx-auto w-full max-w-[1240px]";
const H2 = "text-balance text-[clamp(30px,3.4vw,46px)] font-bold leading-[1.07] tracking-[-0.032em]";
const H3 = "text-xl font-semibold leading-[1.3] tracking-[-0.012em]";
const LEAD = "mt-[18px] max-w-[34em] text-[clamp(18px,1.5vw,21px)] leading-[1.5] text-ink-muted";
const BTN =
  "inline-flex min-h-12 items-center justify-center rounded-[11px] bg-accent-gradient px-[22px] font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const GAP =
  "rounded-md bg-[#fff0bd] px-[7px] py-0.5 [-webkit-box-decoration-break:clone] [box-decoration-break:clone]";

const STEPS = [
  {
    t: "Fill in one brief",
    p: "Your product, price, offer, buyer, tone, launch date and promotion date. You write it once, and every asset uses it.",
  },
  {
    t: "Press Generate",
    p: "Claude, an AI made by Anthropic, writes the strategy, ads, emails and landing page — all from the same brief, all about the same buyer.",
  },
  {
    t: "Review and launch",
    p: "Compare versions, change any line, and ask for new ones when none feels right. Then use the copy wherever you run your campaign.",
  },
];

const MODULES: { t: string; p: string; tag?: string }[] = [
  {
    t: "Campaign workspace",
    p: "The whole launch on one page: strategy, buyer, ads, email plan and weak spots, ready to edit.",
  },
  {
    t: "Meta ad sets",
    p: "Three ads with a hook, a story and an offer — each a different reason to buy.",
    tag: "Deploy to Meta: pilot program — next build",
  },
  {
    t: "Google ad",
    p: "15 short headlines and 4 descriptions, every one counted against Google's character limits.",
  },
  {
    t: "Landing page",
    p: "A finished page with a live preview. Edit any line, then download it as one file for your own site.",
  },
  {
    t: "Emails",
    p: "Full emails with subject lines and preview text. Your two dates set the send plan — the same rules as the demo above.",
  },
  {
    t: "Organic social",
    p: "Content themes and captions written from the same brief, for the channels you post on anyway.",
    tag: "New",
  },
  {
    t: "Launch board",
    p: "Tracks what is left to do before launch, so nothing ships half-checked.",
  },
];

const BELIEFS = [
  {
    t: "Real proof or a blank space",
    p: "We don't write fake reviews or results. Where proof is missing, you see a space to fill.",
  },
  {
    t: "You make the choice",
    p: "You see more than one version, and every line stays yours to change.",
  },
  {
    t: "Honest about weak spots",
    p: "If your offer is unclear or you sound like your competitors, the tool tells you.",
  },
  {
    t: "Limits are counted, not guessed",
    p: "The AI is asked to keep headlines short. Then ordinary code counts the characters to make sure.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Honest preview ribbon */}
      <p className="bg-[#fff0bd] px-[max(5vw,18px)] py-[9px] text-center text-sm">
        Pre-launch product. The yellow spots mark details still to fill in, like pricing.
      </p>

      <SiteNav />

      <main>
        <Hero />

        {/* HOW IT WORKS */}
        <section id="how" className={`${BAND} scroll-mt-20`}>
          <div className={WRAP}>
            <h2 className={H2}>From brief to campaign in three steps</h2>
            <ol className="mt-11 grid gap-[clamp(24px,4vw,56px)] md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.t} className="border-t-2 border-ink pt-[18px]">
                  <h3 className={H3}>{s.t}</h3>
                  <p className="mt-2 text-ink-muted">{s.p}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* AD ANGLES */}
        <section className={`${BAND} bg-bg-soft`}>
          <div className={WRAP}>
            <h2 className={H2}>Three Meta ads, each with its own reason to buy</h2>
            <p className={LEAD}>
              People buy the same product for different reasons, so every campaign starts with three
              angles to test.
            </p>
            <AdAngles />
            <p className="mt-[22px] text-sm text-ink-muted">Sample copy for a sample product.</p>
          </div>
        </section>

        {/* CHECKS */}
        <section className={BAND}>
          <div className={WRAP}>
            <h2 className={H2}>It checks the copy before you use it</h2>
            <div className="mt-11 grid gap-[clamp(28px,5vw,72px)] md:grid-cols-2">
              <CounterDemo />
              <div className="flex flex-col gap-3.5">
                <h3 className={H3}>No made-up reviews</h3>
                <p className="text-ink-muted">
                  If you haven&apos;t given a customer review, your landing page leaves a marked
                  space for a real one. Numbers that aren&apos;t in your brief are flagged so you
                  can check them.
                </p>
                <div className="rounded-xl px-[22px] py-5 text-[clamp(18px,1.7vw,21px)] leading-relaxed shadow-[inset_0_0_0_1.5px_#c9c5bc]">
                  <span className={GAP}>[ADD: a real review from someone who wears it every day]</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EMAIL PLAN DEMO */}
        <section className={`${BAND} bg-bg-soft`}>
          <div className={`${WRAP} grid items-center gap-[clamp(32px,6vw,88px)] md:grid-cols-2`}>
            <div className="order-2 md:order-none">
              <ScheduleDemo />
            </div>
            <div className="order-1 md:order-none">
              <h2 className={H2}>Emails that respect your dates</h2>
              <p className={LEAD}>
                For a launch, your promotion and launch dates set the send plan. Change them here to
                see the plan move.
              </p>
              <ul className="mt-6 border-t border-ink/10">
                <li className="border-b border-ink/10 py-3">
                  <b className="font-semibold">A teaser only if there is a gap</b> between the
                  promotion start and launch day.
                </li>
                <li className="border-b border-ink/10 py-3">
                  <b className="font-semibold">A preview only if the gap is six days or more.</b>
                </li>
                <li className="border-b border-ink/10 py-3">
                  <b className="font-semibold">Last reminder:</b> a deadline is mentioned only if it
                  is real.
                </li>
              </ul>
              <p className="mt-3 text-sm text-ink-muted">
                Same rules as the app — this demo calls the app&apos;s real schedule code.
              </p>
            </div>
          </div>
        </section>

        {/* WHAT YOU GET */}
        <section id="what" className={`${BAND} scroll-mt-20`}>
          <div className={WRAP}>
            <h2 className={H2}>What you get from one brief</h2>
            <p className={LEAD}>
              Everything below comes from the same form, so the buyer in your ads is the buyer in
              your emails.
            </p>
            <div className="mt-9 grid gap-[clamp(24px,4vw,48px)] sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((m) => (
                <div key={m.t} className="border-t-2 border-ink pt-[18px]">
                  {m.tag && (
                    <span className="mb-3 inline-block rounded-[7px] bg-line px-2.5 py-[3px] text-sm font-semibold">
                      {m.tag}
                    </span>
                  )}
                  <h3 className={H3}>{m.t}</h3>
                  <p className="mt-2 text-ink-muted">{m.p}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ABOUT / BELIEFS */}
        <section id="about" className={`${BAND} scroll-mt-20 bg-[#f3c6a3]`}>
          <div className={WRAP}>
            <h2 className={H2}>Launch Command keeps a launch saying one thing</h2>
            <div className="mt-6 max-w-[36em] text-[clamp(18px,1.5vw,20px)] leading-relaxed">
              <p>
                A launch needs ads, emails and a landing page. When each one is written in a
                separate AI chat, nothing makes sure the buyer in your ads is the same buyer in
                your emails — the message drifts.
              </p>
              <p className="mt-4">
                So we replaced the separate prompts with one form. You describe the product once,
                the instructions for the AI are already built in, and one buyer and one message
                carry through every ad, email and page.
              </p>
            </div>
            <h3 className="mt-[clamp(40px,6vw,72px)] text-[clamp(24px,2.4vw,32px)] font-bold tracking-[-0.025em]">
              What we hold on to
            </h3>
            <div className="mt-10 grid gap-x-[clamp(28px,5vw,72px)] gap-y-9 md:grid-cols-2">
              {BELIEFS.map((b) => (
                <div key={b.t}>
                  <h3 className={H3}>{b.t}</h3>
                  <p className="mt-1.5 text-ink/75">{b.p}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className={`${BAND} scroll-mt-20`}>
          <div className={`${WRAP} grid items-start gap-[clamp(32px,6vw,88px)] md:grid-cols-2`}>
            <h2 className={H2}>Good to know before you start</h2>
            <Faq />
          </div>
        </section>

        {/* CLOSE */}
        <section className="relative overflow-hidden bg-[#f0a24e] px-[max(5vw,18px)]">
          <div className={`${WRAP} grid items-center md:grid-cols-[1.1fr_1fr]`}>
            <div className="relative z-[1] pt-12 md:py-[clamp(48px,7vw,104px)]">
              <h2 className={H2}>Start with the product you&apos;re launching next</h2>
              <p className="mt-[18px] max-w-[34em] text-[clamp(18px,1.5vw,21px)] leading-[1.5] text-ink">
                All you need is what it does, who it&apos;s for and when it goes on sale.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/app" className={BTN}>
                  Open the app — free
                </Link>
              </div>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/landing/offer.jpg"
            alt="Sample sunscreen tube on an orange stand"
            className="-mx-[max(5vw,18px)] block aspect-[1.25] max-h-[440px] w-[calc(100%+2*max(5vw,18px))] max-w-none object-cover [mask-image:linear-gradient(transparent,black_12%)] md:absolute md:inset-y-0 md:right-0 md:m-0 md:aspect-auto md:h-full md:max-h-none md:w-[54%] md:object-[80%_62%] md:[mask-image:linear-gradient(90deg,transparent,black_45%)]"
          />
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-accent-hot px-[max(5vw,18px)] text-[#fbeee2]">
        <div className={`${WRAP} grid gap-9 py-[clamp(44px,5vw,72px)] max-[480px]:grid-cols-2 min-[481px]:grid-cols-3 min-[821px]:grid-cols-[1.7fr_1fr_1fr_1fr]`}>
          <div className="max-[820px]:col-span-full">
            <b className="mb-2 block">Launch Command</b>
            <p className="max-w-[26em] opacity-[0.86]">
              One campaign brief for your ads, emails and landing pages. Pre-launch product.
            </p>
          </div>
          <div>
            <b className="mb-2 block">Product</b>
            <ul>
              <li><a href="#how" className="inline-flex min-h-9 items-center no-underline hover:underline">How it works</a></li>
              <li><a href="#what" className="inline-flex min-h-9 items-center no-underline hover:underline">What you get</a></li>
            </ul>
          </div>
          <div>
            <b className="mb-2 block">Company</b>
            <ul>
              <li><a href="#about" className="inline-flex min-h-9 items-center no-underline hover:underline">About</a></li>
              <li><a href="#faq" className="inline-flex min-h-9 items-center no-underline hover:underline">FAQ</a></li>
            </ul>
          </div>
          <div>
            <b className="mb-2 block">App</b>
            <ul>
              <li><Link href="/app" className="inline-flex min-h-9 items-center no-underline hover:underline">Open the app</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
