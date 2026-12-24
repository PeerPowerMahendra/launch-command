"use client";

import { useState } from "react";

/** Renders a landing_page generation as an actual webpage: live iframe preview
 *  plus the complete, downloadable HTML file. (Unchanged from v5 — it works.) */
export function LandingPreview({ html, brandName }: { html: string; brandName: string }) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);

  const fileName =
    (brandName || "landing-page")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") + ".html";

  function download() {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function openTab() {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — ignore */
    }
  }

  const tabCls = (t: string) =>
    `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
      tab === t ? "bg-accent-gradient text-white" : "glass text-ink-muted hover:text-ink"
    }`;
  const actionCls =
    "rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink hover:border-accent";

  return (
    <div className="glass overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex gap-1.5">
          <button onClick={() => setTab("preview")} className={tabCls("preview")}>Preview</button>
          <button onClick={() => setTab("code")} className={tabCls("code")}>HTML</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={openTab} className={actionCls}>Open in new tab</button>
          <button onClick={download} className={actionCls}>Download .html</button>
          <button onClick={copy} className={actionCls}>{copied ? "Copied ✓" : "Copy HTML"}</button>
        </div>
      </div>
      {tab === "preview" ? (
        <iframe title="Landing page preview" srcDoc={html} sandbox="allow-same-origin" className="h-[72vh] w-full bg-white" />
      ) : (
        <pre className="max-h-[72vh] overflow-auto bg-bg-soft p-4 text-xs leading-relaxed text-ink">
          <code>{html}</code>
        </pre>
      )}
    </div>
  );
}
