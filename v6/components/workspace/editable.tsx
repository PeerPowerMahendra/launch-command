"use client";

import { memo, useEffect, useId, useState } from "react";

/* Inline editing primitives (ported from V4's contenteditable system).

   The React/contentEditable trap: if React manages the element's text children,
   any parent re-render while the user is typing clobbers the DOM (and the
   caret). So the editable element's content is injected via
   dangerouslySetInnerHTML and the component is memoized on `value` — React
   leaves the node alone until an external value change (e.g. a regeneration)
   actually replaces it. Commits happen on blur; live keystrokes only feed the
   local char counter.

   Text is read back with innerText (NOT textContent): when the user presses
   Enter the browser inserts <div>/<br> children, and textContent would merge
   their paragraphs into one blob — silent data loss on multi-paragraph bodies. */

function escapeHtml(s: unknown): string {
  // Old saved campaigns can carry missing/odd-typed fields — never crash on them.
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function readText(el: HTMLElement): string {
  return (el.innerText || "").replace(/ /g, " ").replace(/\n+$/, "").trim();
}

type EditableProps = {
  value: string;
  onCommit: (text: string) => void;
  onLive?: (text: string) => void;
  className?: string;
  placeholder?: string;
  /** Accessible name — every ad card holds several textboxes, name each one. */
  label?: string;
  /** Allow Enter to insert line breaks (email bodies, summaries). Default: Enter commits. */
  multiline?: boolean;
  describedBy?: string;
};

export const Editable = memo(
  function Editable({ value: rawValue, onCommit, onLive, className, placeholder, label, multiline, describedBy }: EditableProps) {
    const value = typeof rawValue === "string" ? rawValue : "";
    return (
      <div
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline={multiline || undefined}
        aria-label={label}
        aria-describedby={describedBy}
        data-placeholder={placeholder ?? label}
        spellCheck={false}
        className={`cursor-text rounded-[4px] outline-none ring-accent/40 transition-shadow focus:ring-2 hover:shadow-[0_0_0_1px_rgba(31,30,28,0.25)] ${className || ""}`}
        onInput={(e) => onLive?.(readText(e.currentTarget as HTMLElement))}
        onPaste={(e) => {
          // Paste as plain text — rich markup would render until blur, then vanish.
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
        onBlur={(e) => {
          const text = readText(e.currentTarget as HTMLElement);
          if (text !== value) onCommit(text);
        }}
        onKeyDown={(e) => {
          const el = e.currentTarget as HTMLElement;
          if (e.key === "Escape") {
            // Escape = cancel: restore the committed value, then blur (no commit fires).
            e.preventDefault();
            el.textContent = value;
            onLive?.(value);
            el.blur();
          } else if (e.key === "Enter" && !multiline) {
            // Single-line fields (headlines, subjects, CTAs) must never gain newlines.
            e.preventDefault();
            el.blur();
          }
        }}
        dangerouslySetInnerHTML={{ __html: escapeHtml(value) }}
      />
    );
  },
  (prev, next) => prev.value === next.value && prev.className === next.className
);

/** Editable text with a live character counter against a real platform limit. */
export function EditableCounted({
  value,
  onCommit,
  max,
  label,
  className,
  measure,
  overMessage,
  counterLabel,
}: {
  value: string;
  onCommit: (text: string) => void;
  max: number;
  label?: string;
  className?: string;
  /** Custom length rule (e.g. Meta primary text counts only the FIRST line). */
  measure?: (t: string) => number;
  overMessage?: string;
  counterLabel?: string;
}) {
  const m = measure || ((t: string) => t.length);
  const safeValue = typeof value === "string" ? value : "";
  const [len, setLen] = useState(m(safeValue));
  // Resync after regeneration: the index-keyed instance survives, the text doesn't.
  useEffect(() => setLen(m(safeValue)), [safeValue]); // eslint-disable-line react-hooks/exhaustive-deps
  const counterId = useId();
  const over = len > max;
  return (
    <div>
      <Editable
        value={safeValue}
        onCommit={(t) => { setLen(m(t)); onCommit(t); }}
        onLive={(t) => setLen(m(t))}
        className={className}
        label={label}
        describedBy={counterId}
      />
      <div id={counterId} className={`mt-0.5 text-right font-mono text-[11px] tracking-wider ${over ? "text-amber-700" : "text-ink-faint"}`}>
        <b className={over ? "text-amber-700" : "text-emerald-700"}>{len}</b>/{max}{counterLabel ? ` ${counterLabel}` : ""}
        {over ? ` — ${overMessage || "over the limit, it will be cut off"}` : ""}
      </div>
    </div>
  );
}

/** Small self-contained copy-to-clipboard button with "Copied ✓" feedback. */
export function CopyButton({ text, label = "Copy" }: { text: string | (() => string); label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
          setState("copied");
        } catch {
          setState("failed");
        }
        setTimeout(() => setState("idle"), 1800);
      }}
      className="rounded-md bg-accent/15 px-2.5 py-1 text-[11px] font-semibold text-accent-cyan transition-colors hover:bg-accent/25"
    >
      <span aria-live="polite">{state === "copied" ? "Copied ✓" : state === "failed" ? "Couldn't copy — select & copy manually" : label}</span>
    </button>
  );
}
