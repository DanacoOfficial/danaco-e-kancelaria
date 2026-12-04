// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Ruling } from "@/types";

interface RulingsTableProps {
  rulings: Ruling[];
}

export default function RulingsTable({ rulings }: RulingsTableProps) {
  return (
    <div>
      <h3 className="text-lg font-semibold mb-4 font-display">
        Zestawienie orzeczeń ({rulings.length})
      </h3>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border-default)]">
              <th className="text-left py-2 pr-4 font-medium text-[var(--color-text-muted)]">Sygnatura</th>
              <th className="text-left py-2 px-4 font-medium text-[var(--color-text-muted)]">Sąd</th>
              <th className="text-left py-2 px-4 font-medium text-[var(--color-text-muted)]">Data</th>
              <th className="text-left py-2 pl-4 font-medium text-[var(--color-text-muted)]">Znaczenie</th>
            </tr>
          </thead>
          <tbody>
            {rulings.map((r, i) => (
              <tr key={`${r.signature}-${i}`}className="border-b border-[var(--color-border-subtle)]">
                <td className="py-2 pr-4 font-medium text-[var(--color-brand-primary)]">{r.signature}</td>
                <td className="py-2 px-4">{r.court}</td>
                <td className="py-2 px-4 text-[var(--color-text-muted)]">{r.date}</td>
                <td className="py-2 pl-4 text-[var(--color-text-secondary)]">{r.relevance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {rulings.map((r, i) => (
          <div key={`${r.signature}-${i}`}className="p-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
            <p className="text-sm font-medium text-[var(--color-brand-primary)] mb-1">{r.signature}</p>
            <p className="text-xs text-[var(--color-text-muted)]">{r.court} · {r.date}</p>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">{r.relevance}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
