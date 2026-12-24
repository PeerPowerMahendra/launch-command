import Link from "next/link";

export const metadata = { title: "Privacy — Launch Command" };

export default function Privacy() {
  return (
    <div className="container max-w-2xl py-16">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p className="mt-2 text-sm text-ink-faint">Pre-launch pilot · last updated December 2026</p>
      <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-ink-muted">
        <p><b className="text-ink">Your campaign stays in your browser.</b> Briefs, generated copy, and edits are saved to your own browser&apos;s local storage. We run no accounts and no database yet; clearing your browser data deletes your campaign.</p>
        <p><b className="text-ink">Generation uses Anthropic&apos;s Claude API.</b> When you press Generate, your brief is sent to Anthropic to write the copy, subject to Anthropic&apos;s data policies. We don&apos;t store your brief or the output on our servers.</p>
        <p><b className="text-ink">No invented data, ever.</b> The product never fabricates reviews, statistics, or results — missing proof renders as a visible [ADD: …] gap for you to fill with something real.</p>
        <p><b className="text-ink">No ads, no trackers, no selling data.</b> We don&apos;t run third-party analytics or advertising trackers on this site.</p>
        <p><b className="text-ink">Questions or deletion requests:</b> email <a className="text-accent underline" href="mailto:mahendra@peerpowerfoundation.org">mahendra@peerpowerfoundation.org</a>.</p>
      </div>
      <Link href="/" className="mt-10 inline-block text-sm text-accent underline">← Back to Launch Command</Link>
    </div>
  );
}
