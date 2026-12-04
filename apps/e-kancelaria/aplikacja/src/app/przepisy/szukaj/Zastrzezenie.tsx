// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { Scale } from "lucide-react";

/**
 * Neutralny opis zakresu wyszukiwarki (stan prawny). Bez zastrzeżeń: decyzja właściciela
 * z 12.10.2026 (§ 13.1 pkt 3) dopuszcza jedyny dopisek wyłącznie na stronach poradników i wzorów.
 * Ten sam stopień pisma co omówienie, własna ramka i ikona.
 */
export default function Zastrzezenie({
  tresc = "",
  rozwiniete = true,
}: {
  tresc?: string;
  rozwiniete?: boolean;
}) {
  return (
    <div
      role="note"
      className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/45 bg-[var(--color-brand-gold)]/[0.07] px-4 py-3"
    >
      <Scale
        size={17}
        className="mt-0.5 shrink-0 text-[var(--color-brand-gold)]"
        aria-hidden="true"
      />
      <p className="text-sm font-medium leading-relaxed text-[var(--color-text-secondary)]">
        {tresc && <span className="text-[var(--color-text-primary)]">{tresc}</span>}
        {rozwiniete && (
          <>
            {tresc ? " " : ""}
            Wyszukiwarka pokazuje <strong className="font-semibold">stan prawny</strong> — co
            stanowią przepisy i jak orzekają sądy.
          </>
        )}
      </p>
    </div>
  );
}
