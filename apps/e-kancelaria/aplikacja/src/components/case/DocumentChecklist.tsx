// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { CheckCircle, Circle, FileText } from "lucide-react";
import { DOCUMENT_CHECKLISTS } from "@/utils/caseDetector";

interface DocumentChecklistProps {
  subtypeId: string;
}

export default function DocumentChecklist({ subtypeId }: DocumentChecklistProps) {
  const items = DOCUMENT_CHECKLISTS[subtypeId];
  const [checked, setChecked] = useState<Set<number>>(new Set());

  if (!items?.length) return null;

  const toggle = (idx: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const requiredCount = items.filter((i) => i.required).length;
  const requiredChecked = items.filter((i, idx) => i.required && checked.has(idx)).length;

  return (
    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
      <div className="flex items-center gap-2 mb-3">
        <FileText size={18} className="text-[var(--color-brand-primary)]" />
        <h4 className="text-sm font-bold">Dokumenty do przygotowania</h4>
      </div>

      <div className="space-y-1.5 mb-3">
        {items.map((item, idx) => {
          const isChecked = checked.has(idx);
          return (
            <button
              key={idx}
              type="button"
              aria-pressed={isChecked}
              onClick={() => toggle(idx)}
              className={`w-full flex items-center gap-2.5 text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                isChecked
                  ? "bg-[var(--color-success-bg)] text-[var(--color-text-primary)]"
                  : "hover:bg-[var(--color-bg-surface-2)]"
              }`}
            >
              {isChecked ? (
                <CheckCircle size={16} className="text-[var(--color-success)] shrink-0" aria-hidden="true" />
              ) : (
                <Circle size={16} className="text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
              )}
              <span className={isChecked ? "line-through opacity-60" : ""}>
                {item.doc}
              </span>
              {item.required && !isChecked && (
                <span className="text-xs text-[var(--color-error)] ml-auto shrink-0">wymagane</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="text-xs text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-border-subtle)]">
        ✅ {requiredChecked}/{requiredCount} wymaganych dokumentów
      </div>
    </div>
  );
}
