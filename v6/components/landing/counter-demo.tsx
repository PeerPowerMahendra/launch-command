"use client";

import { useRef, useState } from "react";

/* Working Google-headline counter, ported from the template. Google rejects
   headlines over 30 characters; this counts the same way the app does —
   with ordinary code, spaces included. */

const MAX = 30;

export function CounterDemo() {
  const [value, setValue] = useState("Sunscreen Without White Cast");
  const input = useRef<HTMLInputElement>(null);

  const n = Array.from(value).length;
  const over = n > MAX;
  const verdict =
    `${n} of ${MAX} characters. ` + (over ? `${n - MAX} too many.` : n ? "It fits." : "Type a headline.");

  return (
    <div className="flex flex-col gap-3.5">
      <h3 className="text-xl font-semibold leading-[1.3] tracking-[-0.012em]">Google headlines that fit</h3>
      <p className="text-ink-muted">
        Google rejects headlines over 30 characters. Launch Command counts every one. Try yours:
      </p>
      <label htmlFor="d-head" className="text-sm font-semibold">
        Google headline
      </label>
      <input
        ref={input}
        id="d-head"
        maxLength={80}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="-mt-1 w-full rounded-xl bg-bg-raised px-4 py-3.5 text-[clamp(20px,2.1vw,27px)] font-semibold tracking-[-0.02em] shadow-[inset_0_0_0_1.5px_#c9c5bc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent"
      />
      <div className="h-2 overflow-hidden rounded-[4px] bg-line">
        <i
          className={`block h-full rounded-[4px] transition-[width] duration-150 motion-reduce:transition-none ${
            over ? "bg-[#b3261e]" : "bg-[#2f8f4e]"
          }`}
          style={{ width: `${Math.min(100, (n / MAX) * 100)}%` }}
        />
      </div>
      <p role="status" className={`font-semibold ${over ? "text-[#b3261e]" : "text-[#1c5a30]"}`}>
        {verdict}
      </p>
      <button
        type="button"
        onClick={() => {
          setValue("The Best Sunscreen for Humid Weather");
          input.current?.focus();
        }}
        className="min-h-11 self-start font-semibold text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent"
      >
        Try one that is too long
      </button>
    </div>
  );
}
