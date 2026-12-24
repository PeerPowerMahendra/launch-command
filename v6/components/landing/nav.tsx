"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#what", label: "What you get" },
  { href: "#about", label: "About" },
];

/** Slim sticky top nav ported from the template: wordmark left, anchor links
 *  right, and a simple disclosure menu below 1000px. */
export function SiteNav() {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg-raised px-[max(5vw,18px)]">
      <div className="relative mx-auto flex min-h-[68px] w-full max-w-[1240px] items-center gap-1.5">
        <Link
          href="/"
          className="mr-auto flex min-h-11 items-center gap-2.5 whitespace-nowrap font-semibold tracking-[-0.012em] text-ink no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <svg viewBox="0 0 22 22" aria-hidden="true" className="h-[26px] w-[26px] flex-none">
            <rect width="22" height="22" rx="6" className="fill-ink" />
            <path d="M7 5.5v11h8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Launch Command
        </Link>

        <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="site-links"
          className="min-h-11 rounded-[9px] bg-bg-soft px-3.5 font-semibold min-[1000px]:hidden"
        >
          Menu
        </button>

        <nav
          id="site-links"
          aria-label="Main"
          className={`${
            open ? "grid" : "hidden"
          } absolute inset-x-[calc(-1*max(5vw,18px))] top-[68px] border-b border-line bg-bg-raised px-[max(5vw,18px)] pb-5 pt-2.5 shadow-[0_20px_30px_-20px_rgba(0,0,0,0.25)] min-[1000px]:static min-[1000px]:flex min-[1000px]:items-center min-[1000px]:gap-1 min-[1000px]:border-0 min-[1000px]:bg-transparent min-[1000px]:p-0 min-[1000px]:shadow-none`}
        >
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-[9px] px-[13px] font-medium text-ink-muted no-underline hover:bg-bg-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {l.label}
            </a>
          ))}
          <Link
            href="/app"
            onClick={() => setOpen(false)}
            className="mt-2 inline-flex min-h-11 items-center justify-center rounded-[11px] bg-accent-gradient px-[22px] font-semibold text-white transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent min-[1000px]:ml-2 min-[1000px]:mt-0"
          >
            Open the app
          </Link>
        </nav>
      </div>
    </header>
  );
}
