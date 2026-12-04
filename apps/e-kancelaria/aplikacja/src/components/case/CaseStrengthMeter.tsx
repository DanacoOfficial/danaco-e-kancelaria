// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { Shield } from "lucide-react";
import { useCaseStrength } from "@/hooks/useCaseStrength";

interface CaseStrengthMeterProps {
  answers: Record<string, string>;
  fileCount: number;
}

export const TYTUL_KOMPLETNOSCI = "Kompletność informacji do analizy";
export const OPIS_KOMPLETNOSCI = "Wskaźnik mierzy tylko, ile informacji podano w formularzu. Nie ocenia szans ani zasadności sprawy.";

export default function CaseStrengthMeter({ answers, fileCount }: CaseStrengthMeterProps) {
  const { score, level, label, tips } = useCaseStrength(answers, fileCount);

  const color = level === "strong" ? "text-green-700" : level === "medium" ? "text-amber-700" : "text-red-700";
  const bgColor = level === "strong" ? "bg-green-500" : level === "medium" ? "bg-amber-500" : "bg-red-400";

  return (
    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
      <div className="flex items-center gap-2 mb-3">
        <Shield size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
        <h4 className="text-sm font-bold">{TYTUL_KOMPLETNOSCI}</h4>
      </div>
      <p className="text-xs text-[var(--color-text-muted)] mb-3">{OPIS_KOMPLETNOSCI}</p>

      {/* Progress bar */}
      <div className="w-full bg-[var(--color-border-subtle)] rounded-full h-2.5 mb-2">
        <div
          className={`h-full rounded-full transition-all duration-500 ${bgColor}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <div className="flex justify-between items-baseline mb-3">
        <span className={`text-sm font-bold ${color}`}>{label}</span>
        <span className={`text-lg font-bold ${color}`}>{score}%</span>
      </div>

      {/* Tips */}
      {tips.length > 0 && (
        <div className="space-y-1">
          {tips.map((tip, i) => (
            <p key={i} className="text-xs text-[var(--color-text-muted)] flex items-start gap-1.5">
              <span className="text-amber-500 shrink-0" aria-hidden="true">💡</span>
              {tip}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
