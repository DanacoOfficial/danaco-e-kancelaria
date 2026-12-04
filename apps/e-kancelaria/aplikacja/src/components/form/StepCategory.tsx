// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import {
  FileText,
  Pen,
  FileSignature,
  Heart,
  AlertCircle,
  Gavel,
  Shield,
  Briefcase,
  Building,
  HelpCircle,
  Scroll,
  ShoppingCart,
  type LucideProps,
} from "lucide-react";
import { categories } from "@/data/categories";

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  FileText,
  Pen,
  FileSignature,
  Heart,
  AlertCircle,
  Gavel,
  Shield,
  Briefcase,
  Building,
  HelpCircle,
  Scroll,
  ShoppingCart,
};

interface StepCategoryProps {
  selected: string | null;
  onSelect: (id: string) => void;
}

export default function StepCategory({
  selected,
  onSelect,
}: StepCategoryProps) {
  return (
    <div>
      <h2
        className="text-xl md:text-2xl font-bold mb-2 font-display"
      >
        Jakiej sprawy dotyczy Twoje zgłoszenie?
      </h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-6">
        Wybierz kategorię, która najlepiej opisuje Twoją sytuację.
      </p>

      <div
        className="grid gap-3"
        role="radiogroup"
        aria-label="Kategoria sprawy"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(250px, 100%), 1fr))" }}
      >
        {categories.map((cat) => {
          const Icon = iconMap[cat.icon] || HelpCircle;
          const isSelected = selected === cat.id;

          return (
            <button
              key={cat.id}
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(cat.id)}
              className={`flex items-center gap-3 p-4 rounded-[var(--radius-card)] border text-left transition-all ${
                isSelected
                  ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)] shadow-sm"
                  : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-surface-2)]"
              }`}
            >
              <Icon
                size={22}
                className={
                  isSelected
                    ? "text-[var(--color-brand-primary)]"
                    : "text-[var(--color-text-muted)]"
                }
              />
              <div className="min-w-0">
                <span className="text-sm font-medium block">{cat.label}</span>
                {cat.description && (
                  <span className="text-xs text-[var(--color-text-muted)] block mt-0.5">{cat.description}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
