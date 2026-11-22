// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { kwotaZGroszami, rozbicieVat, STAWKA_VAT_PROC } from "@/lib/vat";

interface Props {
  nettoGr: number;
  waluta?: "pln" | "eur";
  className?: string;
}

/** Koszyk i podsumowanie zamówienia: cena netto, kwota VAT i cena brutto do zapłaty, liczbowo. */
export default function RozbicieVat({ nettoGr, waluta = "pln", className = "" }: Props) {
  const r = rozbicieVat(nettoGr);
  return (
    <dl className={`space-y-1 text-sm ${className}`}>
      <div className="flex justify-between gap-4">
        <dt className="text-[var(--color-text-secondary)]">Cena netto</dt>
        <dd>{kwotaZGroszami(r.nettoGr, waluta)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-[var(--color-text-secondary)]">VAT {STAWKA_VAT_PROC}%</dt>
        <dd>{kwotaZGroszami(r.vatGr, waluta)}</dd>
      </div>
      <div className="flex justify-between gap-4 font-bold">
        <dt>Do zapłaty (brutto)</dt>
        <dd className="text-[var(--color-brand-primary)]">{kwotaZGroszami(r.bruttoGr, waluta)}</dd>
      </div>
    </dl>
  );
}
