/* FAQ as native <details>, ported from the template's "Good to know before
   you start". Where the template is honest about what is undecided (pricing),
   this stays honest. */

const ITEMS: { q: string; a: React.ReactNode }[] = [
  {
    q: "Does it send emails or publish ads?",
    a: (
      <>
        No. You copy the emails and ads into the tools you already use, and download the landing
        page as a file. A pilot that creates your campaign in Meta Ads Manager — every ad paused
        until you switch it on — is planned for the next build.
      </>
    ),
  },
  {
    q: "Can I use the copy exactly as it comes?",
    a: (
      <>
        Read it first. The checks catch long headlines, numbers that aren&apos;t in your brief and
        some risky phrases, but a person still has to confirm every claim.
      </>
    ),
  },
  {
    q: "Can I get different versions?",
    a: (
      <>
        Yes. Ads, emails and landing pages each have a button for new ones, and you can say what
        should be different.
      </>
    ),
  },
  {
    q: "What does it cost?",
    a: (
      <span className="rounded-md bg-[#fff0bd] px-[7px] py-0.5 [-webkit-box-decoration-break:clone] [box-decoration-break:clone]">
        To fill in: pricing hasn&apos;t been decided yet.
      </span>
    ),
  },
];

export function Faq() {
  return (
    <div>
      {ITEMS.map((it, i) => (
        <details key={it.q} open={i === 0} className="border-t border-line last:border-b">
          <summary className="cursor-pointer py-[18px] text-lg font-semibold [&::-webkit-details-marker]:text-ink-faint">
            {it.q}
          </summary>
          <p className="max-w-[38em] pb-5 leading-relaxed text-ink-muted">{it.a}</p>
        </details>
      ))}
    </div>
  );
}
