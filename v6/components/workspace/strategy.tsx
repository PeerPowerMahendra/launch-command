"use client";

import type { CampaignWorkspaceOutput } from "@/lib/generators/schemas";
import { Editable, CopyButton } from "./editable";

export function StrategyView({
  workspace,
  onEditSummary,
  onEditPersona,
}: {
  workspace: CampaignWorkspaceOutput;
  onEditSummary: (text: string) => void;
  onEditPersona: (field: keyof CampaignWorkspaceOutput["persona"], text: string) => void;
}) {
  const p = workspace.persona;
  const personaText = () =>
    [`Persona — ${p.name}`, `Age: ${p.age_range}`, `Location: ${p.location}`, `Current alternatives: ${p.current_alternatives}`, `Desires: ${p.desires}`, `Pain points: ${p.pain_points}`].join("\n");

  const rows: Array<{ key: keyof CampaignWorkspaceOutput["persona"]; label: string }> = [
    { key: "age_range", label: "Age" },
    { key: "location", label: "Location" },
    { key: "current_alternatives", label: "Tried already" },
    { key: "desires", label: "Wants" },
    { key: "pain_points", label: "In their words" },
  ];

  return (
    <div className="space-y-5">
      <div className="glass rounded-2xl p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-mono text-[10px] uppercase tracking-widest text-accent-cyan">Executive summary</h3>
          <CopyButton text={() => workspace.executive_summary} />
        </div>
        <Editable value={workspace.executive_summary} onCommit={onEditSummary} className="text-[15px] leading-relaxed" label="Executive summary" multiline />
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-mono text-[10px] uppercase tracking-widest text-accent-cyan">Persona</h3>
          <CopyButton text={personaText} />
        </div>
        <Editable value={p.name} onCommit={(t) => onEditPersona("name", t)} className="text-base font-semibold" label="Persona name" placeholder="Persona name" />
        <dl className="mt-3 space-y-3">
          {rows.map((r) => (
            <div key={r.key}>
              <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">{r.label}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-ink-muted">
                <Editable value={p[r.key]} onCommit={(t) => onEditPersona(r.key, t)} label={r.label} multiline />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
