// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import type { Odsylacz } from "@/data/powiazania-tresci";

/** Lista odsyłaczy wewnętrznych (orzeczenia, poradniki) w ramce zgodnej z blokami poradnikowymi. */
export default function PowiazaneTresci({
  naglowek,
  odsylacze,
  className = "",
}: {
  naglowek: string;
  odsylacze: Odsylacz[];
  className?: string;
}) {
  if (odsylacze.length === 0) return null;
  return (
    <div className={`rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 ${className}`}>
      <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">{naglowek}</h2>
      <ul className="space-y-2">
        {odsylacze.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-brand-primary)] hover:underline"
            >
              {o.tytul}
            </Link>
            {o.opis ? <span className="block text-xs text-[var(--color-text-muted)]">{o.opis}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
