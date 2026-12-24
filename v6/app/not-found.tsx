import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <p className="font-mono text-[11px] uppercase tracking-widest text-ink-faint">404</p>
      <h1 className="text-2xl font-bold">That page doesn&apos;t exist.</h1>
      <p className="text-sm text-ink-muted">The campaign workspace is at /app, and the front door is below.</p>
      <Link href="/" className="rounded-lg bg-accent-gradient px-4 py-2 text-sm font-bold text-white">Back to Launch Command</Link>
    </div>
  );
}
