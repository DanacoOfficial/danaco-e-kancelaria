// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { Database } from "lucide-react";
import { adresStrefy } from "@/lib/strefa-klienta";

/**
 * Zaproszenie zamiast treści dla osoby bez konta. Ten sam próg co w reszcie
 * strefy prawa: repozytorium bazy jest bezpłatne, ale po założeniu konta.
 */
export default function ZaproszenieKonta({ sciezkaPowrotu }: { sciezkaPowrotu: string }) {
  const powrot = encodeURIComponent(sciezkaPowrotu);
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/35 bg-[var(--color-bg-surface)] p-8 text-center">
      <Database size={28} className="mx-auto text-[var(--color-brand-gold)] mb-4" aria-hidden="true" />
      <h2 className="font-display text-2xl font-bold mb-3 text-[var(--color-text-primary)]">
        Repozytorium bazy wymaga konta
      </h2>
      <p className="text-base text-[var(--color-text-secondary)] max-w-xl mx-auto mb-6">
        Dostęp do pełnego zbioru aktów prawnych bazy Danaco LEX jest bezpłatny, ale po
        założeniu konta. Bez opłat i bez hasła — wystarczy adres e-mail, na który przyjdzie
        odsyłacz.
      </p>
      <Link
        href={adresStrefy(`/zaloguj?powrot=${powrot}`)}
        className="inline-block rounded-xl bg-[var(--color-brand-primary)] text-white px-6 py-3 font-medium"
      >
        Przejdź do logowania
      </Link>
    </div>
  );
}
