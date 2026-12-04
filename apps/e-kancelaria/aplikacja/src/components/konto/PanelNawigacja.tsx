// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { LayoutDashboard, FolderOpen, FilePlus2, Library, CreditCard } from "lucide-react";
import { adresStrefy } from "@/lib/strefa-klienta";

export type ZakladkaPanelu = "przeglad" | "pliki" | "zlecenie" | "baza-lex" | "plan";

const ZAKLADKI: Array<{ id: ZakladkaPanelu; etykieta: string; href: string; Ikona: typeof LayoutDashboard }> = [
  { id: "przeglad", etykieta: "Moje sprawy", href: adresStrefy("/panel"), Ikona: LayoutDashboard },
  { id: "pliki", etykieta: "Moje pliki", href: adresStrefy("/panel/pliki"), Ikona: FolderOpen },
  { id: "zlecenie", etykieta: "Uruchom analizę", href: adresStrefy("/panel/zlecenie"), Ikona: FilePlus2 },
  { id: "baza-lex", etykieta: "DanacoLex", href: adresStrefy("/panel/baza-lex"), Ikona: Library },
  { id: "plan", etykieta: "Mój profil", href: adresStrefy("/panel/plan"), Ikona: CreditCard },
];

/** Nawigacja interfejsu konta: wspólna dla wszystkich stron panelu (także kreatora zlecenia w panelu). */
export default function PanelNawigacja({ aktywna }: { aktywna: ZakladkaPanelu }) {
  return (
    <nav aria-label="Panel konta" className="mb-8 -mx-1 overflow-x-auto">
      <ul className="flex gap-1 min-w-max px-1 border-b border-[var(--color-border-subtle)]">
        {ZAKLADKI.map(({ id, etykieta, href, Ikona }) => (
          <li key={id}>
            <Link
              href={href}
              aria-current={id === aktywna ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                id === aktywna
                  ? "border-[var(--color-brand-primary)] text-[var(--color-brand-primary)]"
                  : "border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              <Ikona size={15} aria-hidden="true" />
              {etykieta}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
