// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Finding } from "@/types";

interface FindingCardProps {
  finding: Finding;
}

export default function FindingCard({ finding }: FindingCardProps) {
  return (
    <div className="p-5 rounded-[var(--radius-card)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
      <div className="flex items-start gap-3">
        <span className="text-lg font-bold text-[var(--color-brand-primary)] shrink-0">
          {finding.number}
        </span>
        <div>
          <p className="text-xs font-medium text-[var(--color-brand-primary)] mb-1">
            {finding.legalBasis}
          </p>
          <p className="text-sm text-[var(--color-text-primary)] mb-2">
            {finding.description}
          </p>
          {finding.ruling && (
            <p className="text-xs text-[var(--color-text-muted)] italic">
              {finding.ruling}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
