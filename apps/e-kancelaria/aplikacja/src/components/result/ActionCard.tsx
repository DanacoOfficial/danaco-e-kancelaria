// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import type { AnalysisResult } from "@/types";
import { Download } from "lucide-react";

interface ActionCardProps {
  action: AnalysisResult["action"];
  result?: AnalysisResult;
}

function generateDocument(result: AnalysisResult): string {
  const now = new Date().toLocaleDateString("pl-PL");
  const lines: string[] = [];

  lines.push("═══════════════════════════════════════════════════════");
  lines.push("          ANALIZA PRAWNA — e-kancelaria.app");
  lines.push(`          Data: ${now}`);
  lines.push("═══════════════════════════════════════════════════════");
  lines.push("");
  lines.push("ZALECANE DZIAŁANIE:");
  lines.push(`  ${result.action.title}`);
  lines.push("");
  lines.push(`  ${result.action.description}`);
  if (result.action.deadline) {
    lines.push("");
    lines.push(`  ⚠ TERMIN: ${result.action.deadline}`);
  }
  lines.push("");

  if (result.findings.length > 0) {
    lines.push("───────────────────────────────────────────────────────");
    lines.push("USTALENIA PRAWNE:");
    lines.push("");
    for (const f of result.findings) {
      lines.push(`  ${f.number}. PODSTAWA: ${f.legalBasis}`);
      lines.push(`     ${f.description}`);
      if (f.ruling && f.ruling !== "Brak") {
        lines.push(`     Orzeczenie: ${f.ruling}`);
      }
      lines.push("");
    }
  }

  if (result.rulings.length > 0) {
    lines.push("───────────────────────────────────────────────────────");
    lines.push("ORZECZNICTWO:");
    lines.push("");
    for (const r of result.rulings) {
      if (r.signature === "Brak") continue;
      lines.push(`  ${r.signature} — ${r.court} (${r.date})`);
      lines.push(`  ${r.relevance}`);
      lines.push("");
    }
  }

  lines.push("═══════════════════════════════════════════════════════");
  lines.push("  Dokument wygenerowany przez LexAI by Danaco");
  lines.push("  e-kancelaria.app | support@e-kancelaria.app");
  lines.push("═══════════════════════════════════════════════════════");

  return lines.join("\n");
}

export default function ActionCard({ action, result }: ActionCardProps) {
  const handleDownload = () => {
    if (!result) return;
    const content = generateDocument(result);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analiza-prawna-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Natychmiastowe zwolnienie adresu przerywa pobieranie w części przeglądarek (Safari, Firefox).
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="p-6 rounded-[var(--radius-card)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-brand-primary)]">
      <h3 className="text-base font-semibold text-[var(--color-brand-primary)] mb-2">
        Zalecane działanie
      </h3>
      <p className="text-sm font-medium mb-1">{action.title}</p>
      <p className="text-sm text-[var(--color-text-secondary)] mb-4">
        {action.description}
      </p>
      {action.deadline && (
        <p className="text-xs font-semibold text-[var(--color-error)] mb-4">
          Termin: {action.deadline}
        </p>
      )}
      <div className="flex flex-col sm:flex-row gap-3">
        {result && (
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] text-sm font-medium hover:bg-[var(--color-bg-brand-subtle)] transition-colors"
          >
            Pobierz analizę <Download size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
