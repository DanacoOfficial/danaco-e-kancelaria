// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { subtypes } from "@/data/categories";

interface StepSubtypeProps {
  categoryId: string;
  selected: string | null;
  onSelect: (id: string) => void;
}

export default function StepSubtype({
  categoryId,
  selected,
  onSelect,
}: StepSubtypeProps) {
  const items = subtypes[categoryId] || [];

  return (
    <div>
      <h2
        className="text-xl md:text-2xl font-bold mb-2 font-display"
      >
        Doprecyzuj swoją sprawę <span className="text-sm font-normal text-[var(--color-text-muted)]">(zalecane)</span>
      </h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-6">
        Wybierz najbardziej pasujący podtyp — dopasujemy do niego pytania. Bez wyboru zadamy pytania ogólne.
      </p>

      <div className="space-y-2" role="radiogroup" aria-label="Podtyp sprawy">
        {items.map((sub) => (
          <button
            key={sub.id}
            role="radio"
            aria-checked={selected === sub.id}
            onClick={() => onSelect(sub.id)}
            className={`w-full flex items-center p-4 rounded-[var(--radius-card)] border text-left transition-all ${
              selected === sub.id
                ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]"
                : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:border-[var(--color-brand-primary)]"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full border-2 mr-3 shrink-0 ${
                selected === sub.id
                  ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]"
                  : "border-[var(--color-border-default)]"
              }`}
            >
              {selected === sub.id && (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
              )}
            </div>
            <div>
              <span className="text-sm font-medium block">{sub.label}</span>
              {sub.description && (
                <span className="text-xs text-[var(--color-text-muted)] block mt-0.5">{sub.description}</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
