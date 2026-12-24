"use client";

/* Launch module — Phase A state. The real Meta deploy (pilot accounts,
   paused-by-default, Ads Manager deep link) ships in Phase B. Until then this
   module is HONEST about what it is: selection + budget carry over, the deploy
   button stays locked, and nothing pretends to be live. No simulations, ever. */

export function LaunchView({
  selectedCount,
  setCount,
  budget,
  onBudget,
}: {
  selectedCount: number;
  setCount: number;
  budget: string;
  onBudget: (v: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="glass rounded-2xl p-4">
          <p className="flex items-center gap-2 text-sm font-bold">
            Meta
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">pilot program · next build</span>
          </p>
          <p className="mt-1 text-xs text-ink-muted">Real deploy to your ad account — everything created paused. We connect pilot accounts by hand; no token ever touches the browser.</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="flex items-center gap-2 text-sm font-bold">
            Google
            <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">copy export only</span>
          </p>
          <p className="mt-1 text-xs text-ink-muted">No fake deploys. Export your headlines & descriptions and paste them into Google Ads.</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="flex items-center gap-2 text-sm font-bold">
            Email
            <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">copy export only</span>
          </p>
          <p className="mt-1 text-xs text-ink-muted">Copy each email (merge tags included) into your email tool of choice.</p>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-ink-muted">
            <b className="text-ink">{selectedCount} ad{selectedCount === 1 ? "" : "s"}</b> selected across <b className="text-ink">{setCount} ad set{setCount === 1 ? "" : "s"}</b>
            <span className="text-ink-faint"> — choose in 02 Ads</span>
          </p>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-ink-muted">
              Daily budget $
              <input
                value={budget}
                onChange={(e) => onBudget(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
                inputMode="numeric"
                className="w-20 rounded-lg border border-line bg-bg-soft px-3 py-2 text-sm text-ink outline-none focus:border-accent"
              />
            </label>
            <button
              type="button"
              disabled
              title="Meta deploy ships in the next build (Phase B) — your selection and budget carry over."
              className="cursor-not-allowed rounded-lg bg-ink/10 px-4 py-2 text-sm font-bold text-ink-faint"
            >
              Deploy to Meta (paused) — next build
            </button>
          </div>
        </div>
        <p className="mt-2 text-right text-[11px] text-ink-faint">Your ad selection and budget carry over when deploy ships.</p>
        <div className="mt-4 rounded-r-xl border-l-2 border-emerald-600 bg-emerald-600/10 px-4 py-3 text-sm text-ink-muted">
          <b className="text-emerald-700">How deploy will work:</b> one click creates the campaign in your real Meta ad account with every ad set and ad — <b className="text-ink">all PAUSED</b>. Nothing spends until you switch it on inside Meta Ads Manager. If creation fails midway, the partial campaign is removed automatically.
        </div>
      </div>
    </div>
  );
}
