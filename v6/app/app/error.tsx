"use client";

export default function WorkspaceError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="font-mono text-[11px] uppercase tracking-widest text-ink-faint">Something broke</p>
      <h1 className="text-xl font-bold">The workspace hit an error.</h1>
      <p className="max-w-md text-sm text-ink-muted">
        This usually means a campaign saved by an older version of the app doesn&apos;t fit the new one.
        Try again first; if it keeps happening, reset the saved campaign (your access code is kept).
      </p>
      <div className="flex gap-3">
        <button onClick={() => reset()} className="rounded-lg border border-line bg-bg-raised px-4 py-2 text-sm font-bold">
          Try again
        </button>
        <button
          onClick={() => {
            try {
              localStorage.removeItem("lc:v6:campaign");
            } catch {
              /* ignore */
            }
            location.reload();
          }}
          className="rounded-lg bg-accent-gradient px-4 py-2 text-sm font-bold text-white"
        >
          Reset saved campaign
        </button>
      </div>
    </div>
  );
}
