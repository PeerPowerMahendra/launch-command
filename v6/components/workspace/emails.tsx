"use client";

import type { CampaignWorkspaceOutput, EmailSequenceOutput } from "@/lib/generators/schemas";
import { Editable, CopyButton } from "./editable";

export function EmailPlan({
  overview,
  onEdit,
}: {
  overview: CampaignWorkspaceOutput["email_overview"];
  onEdit: (idx: number, field: "send_timing" | "goal", text: string) => void;
}) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="mb-3 font-mono text-[10px] uppercase tracking-widest text-accent-cyan">Send plan</h3>
      <div className="space-y-0">
        {overview.map((e, i) => (
          <div key={i} className="flex gap-4 border-b border-line py-3 last:border-0">
            <div className="w-28 shrink-0 font-mono text-[11px] font-semibold tracking-wider text-accent-cyan">
              <Editable value={e.send_timing} onCommit={(t) => onEdit(i, "send_timing", t)} label="Send timing" />
            </div>
            <div className="flex-1 text-sm text-ink-muted">
              <Editable value={e.goal} onCommit={(t) => onEdit(i, "goal", t)} label="Email goal" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmailSequence({
  emails,
  onEdit,
}: {
  emails: EmailSequenceOutput["emails"];
  onEdit: (idx: number, field: "send_timing" | "subject_line" | "subject_line_variant_b" | "preview_text" | "body" | "cta", text: string) => void;
}) {
  const emailText = (e: EmailSequenceOutput["emails"][number]) =>
    [`${e.send_timing}`, `Subject: ${e.subject_line}`, `Subject B: ${e.subject_line_variant_b}`, `Preview: ${e.preview_text}`, "", e.body, "", `CTA: ${e.cta}`].join("\n");

  return (
    <div className="space-y-4">
      {emails.map((e, i) => (
        <div key={i} className="glass rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-accent-cyan">
              <Editable value={e.send_timing} onCommit={(t) => onEdit(i, "send_timing", t)} className="inline" label="Send timing" />
            </span>
            <CopyButton text={() => emailText(e)} label="Copy email" />
          </div>
          <div className="text-[15px] font-semibold">
            <Editable value={e.subject_line} onCommit={(t) => onEdit(i, "subject_line", t)} label="Subject line" />
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">B: </span>
            <Editable value={e.subject_line_variant_b} onCommit={(t) => onEdit(i, "subject_line_variant_b", t)} className="inline" label="Subject line variant B" />
          </div>
          <div className="mt-1 text-xs text-ink-faint">
            <span className="font-mono text-[10px] uppercase tracking-wider">preview: </span>
            <Editable value={e.preview_text} onCommit={(t) => onEdit(i, "preview_text", t)} className="inline" label="Preview text" />
          </div>
          <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
            <Editable value={e.body} onCommit={(t) => onEdit(i, "body", t)} label="Email body" multiline />
          </div>
          <div className="mt-3 inline-block rounded-lg bg-accent/15 px-3 py-1.5 text-xs font-bold text-accent-cyan">
            <Editable value={e.cta} onCommit={(t) => onEdit(i, "cta", t)} className="inline" label="Button text" placeholder="CTA" />
          </div>
        </div>
      ))}
    </div>
  );
}
