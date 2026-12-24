"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-bold">Something went wrong.</h1>
      <button onClick={() => reset()} className="rounded-lg bg-accent-gradient px-4 py-2 text-sm font-bold text-white">
        Try again
      </button>
    </div>
  );
}
