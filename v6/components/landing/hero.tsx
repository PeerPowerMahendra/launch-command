"use client";

import { useState } from "react";
import Link from "next/link";

/* Hero ported from the template: two live inputs on the left, and an
   em-scaled scene of four device mocks on the right. Every typed word is
   mirrored into the landing-page, Meta ad, Google ad and email drafts.
   The scene sizes itself with container-query units (100cqw / 70), exactly
   like the template's .scene rule. Like the template, there is no entrance
   animation — the drafts are visible even before JavaScript runs. */

const SHADOW = "shadow-[0_0.1em_0.3em_#4a250f33,0_2em_4em_-1em_#4a250f66]";

export function Hero() {
  const [name, setName] = useState("Invisible Shield Sunscreen");
  const [edge, setEdge] = useState(
    "A transparent SPF 50 gel with no visible white cast and no greasy residue."
  );

  const tName = name.trim() || "Your product";
  const tEdge = edge.trim() || "What makes it different appears here.";

  return (
    <section className="grid min-h-0 grid-cols-[minmax(0,1fr)] min-[1000px]:min-h-[min(780px,calc(100vh-68px))] min-[1000px]:grid-cols-[minmax(0,1fr)_minmax(0,1.24fr)]">
      {/* Left: the pitch and the two live inputs */}
      <div className="flex flex-col justify-center px-[max(5vw,18px)] py-[clamp(36px,4.5vw,72px)] min-[1000px]:pl-[max(5vw,18px,calc((100vw-1240px)/2))] min-[1000px]:pr-[clamp(24px,4vw,64px)]">
        <h1 className="text-balance text-[clamp(36px,4.5vw,60px)] font-bold leading-[1.07] tracking-[-0.032em]">
          Write one brief. Get your whole launch campaign.
        </h1>
        <p className="mt-[18px] max-w-[34em] text-[clamp(18px,1.5vw,21px)] leading-[1.5] text-ink-muted">
          Launch Command turns the facts about your product into Meta ads, Google ads, emails and a
          landing page that all say the same thing.
        </p>

        <div className="mt-[30px] border-t border-line">
          <div className="border-b border-line">
            <label htmlFor="d-name" className="block pt-3 text-sm font-semibold">
              Your product
            </label>
            <input
              id="d-name"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="-mx-2 block w-[calc(100%+16px)] rounded-lg bg-transparent px-2 pb-2.5 pt-[7px] leading-[1.45] hover:bg-bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </div>
          <div className="border-b border-line">
            <label htmlFor="d-edge" className="block pt-3 text-sm font-semibold">
              What makes it different
            </label>
            <textarea
              id="d-edge"
              rows={2}
              maxLength={160}
              value={edge}
              onChange={(e) => setEdge(e.target.value)}
              className="-mx-2 block w-[calc(100%+16px)] resize-none rounded-lg bg-transparent px-2 pb-2.5 pt-[7px] leading-[1.45] hover:bg-bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </div>
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          Change the words and watch the drafts change. These are drafts from your brief — the app
          writes the real copy. The pictures show a sample product.
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/app"
            className="inline-flex min-h-12 items-center justify-center rounded-[11px] bg-accent-gradient px-[22px] font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Open the app — free
          </Link>
          <a
            href="#what"
            className="inline-flex min-h-12 items-center justify-center rounded-[11px] bg-bg-raised px-[22px] font-semibold text-ink ring-1 ring-inset ring-line transition hover:bg-bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            See what you get
          </a>
        </div>
      </div>

      {/* Right: peach stage with four em-scaled device mocks */}
      <div className="grid place-items-center overflow-hidden bg-[#f3c6a3] py-[26px] [container-type:inline-size]">
        <div
          role="group"
          aria-label="Draft landing page, Meta ad, Google ad and email"
          className="relative h-[71em] w-[66em] text-ink"
          style={{ fontSize: "min(calc(100cqw / 70), 10.6px)" }}
        >
          {/* Landing page in browser chrome */}
          <div className={`absolute left-[13em] top-0 h-[38em] w-[53em] overflow-hidden rounded-[1.3em] bg-bg-raised ${SHADOW}`}>
            <div className="flex h-[3em] items-center gap-[0.6em] border-b border-line bg-[#fbfaf8] px-[1.2em]">
              <i className="h-[0.85em] w-[0.85em] rounded-full bg-[#d9d6cf]" />
              <i className="h-[0.85em] w-[0.85em] rounded-full bg-[#d9d6cf]" />
              <i className="h-[0.85em] w-[0.85em] rounded-full bg-[#d9d6cf]" />
              <span className="ml-[1em] text-[1.05em] text-ink-muted">Your landing page</span>
            </div>
            <div className="relative h-[35em]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/wide.jpg" alt="Sample sunscreen tube in window light" className="h-full w-full object-cover" />
              <div className="absolute left-[17em] top-[6em] w-[17.5em] text-[#2a1a12]">
                <b className="line-clamp-4 block text-[2.7em] font-semibold leading-[1.06] tracking-[-0.035em] [overflow-wrap:anywhere]">
                  {tName}
                </b>
                <p className="mt-[0.8em] line-clamp-5 text-[1.35em] leading-[1.45]">{tEdge}</p>
                <span className="mt-[1em] inline-block rounded-[0.55em] bg-[#c2410c] px-[1.1em] py-[0.7em] text-[1.35em] font-semibold text-white">
                  Buy now
                </span>
              </div>
            </div>
          </div>

          {/* Meta feed ad in a phone frame */}
          <div className={`absolute left-0 top-[15em] z-[2] h-[55em] w-[27em] overflow-hidden rounded-[4.2em] border-[0.75em] border-[#1b1a19] bg-bg-raised ${SHADOW}`}>
            <div className="flex items-center gap-[0.9em] px-[1.4em] pt-[3.2em]">
              <i className="h-[3em] w-[3em] flex-none rounded-full bg-[#e2581c]" />
              <div className="min-w-0">
                <b className="block overflow-hidden text-ellipsis whitespace-nowrap text-[1.25em] leading-[1.25]">{tName}</b>
                <small className="text-[1.1em] text-ink-muted">Sponsored</small>
              </div>
            </div>
            <p className="mx-[1.1em] mb-[0.9em] mt-[0.8em] line-clamp-5 h-[7.1em] text-[1.28em] leading-[1.42]">{tEdge}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/hook.jpg" alt="Sample sunscreen tube beside a smear of clear gel" className="aspect-square w-full object-cover" />
            <div className="flex items-center justify-between gap-[1em] bg-bg-soft px-[1.4em] py-[1.1em]">
              <b className="max-h-[2.5em] overflow-hidden text-[1.22em] leading-[1.25]">{tName}</b>
              <span className="flex-none whitespace-nowrap rounded-[0.6em] bg-bg-raised px-[0.8em] py-[0.6em] text-[1.12em] font-semibold">
                Shop now
              </span>
            </div>
          </div>

          {/* Google SERP card */}
          <div className={`absolute left-[29.5em] top-[40em] h-[13.4em] w-[36.5em] rounded-[1.3em] bg-bg-raised px-[1.8em] py-[1.6em] ${SHADOW}`}>
            <small className="text-[1.1em] text-ink-muted">Sponsored, Google Search</small>
            <b className="my-[0.35em] block max-h-[2.56em] overflow-hidden text-[1.62em] font-medium leading-[1.28] text-[#1a4fc4]">
              {tName}
            </b>
            <p className="line-clamp-2 text-[1.22em] leading-[1.42] text-ink-muted">{tEdge}</p>
          </div>

          {/* Email card */}
          <div className={`absolute left-[29.5em] top-[55.2em] grid h-[14.8em] w-[36.5em] grid-cols-[9.6em_1fr] items-center gap-[1.5em] rounded-[1.3em] bg-bg-raised px-[1.8em] py-[1.7em] ${SHADOW}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/story.jpg" alt="" className="h-[11.2em] w-[9.6em] rounded-[0.9em] object-cover" />
            <div className="min-w-0">
              <small className="text-[1.1em] text-ink-muted">Email</small>
              <b className="mb-[0.25em] mt-[0.2em] block max-h-[2.5em] overflow-hidden text-[1.5em] leading-[1.25]">
                {tName} is here
              </b>
              <p className="line-clamp-2 text-[1.22em] leading-[1.42] text-ink-muted">{tEdge}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
