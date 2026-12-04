// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
export function DopisekNetto({ className = "" }: { className?: string }) {
  return (
    // Mały druk, ale nie mniejszy niż 11 px, bez przezroczystości: kolor dziedziczy po cenie (kontrast WCAG 1.4.3 także na ciemnym tle).
    <small className={`ml-1 align-baseline text-[length:max(0.62em,11px)] font-normal leading-none whitespace-nowrap ${className}`}>
      cena netto
    </small>
  );
}

interface Props {
  kwota: string;
  className?: string;
  /** Atrybut `data-gold` stylów modułowych. */
  zlota?: boolean;
}

/** Kwota z cennika z dopiskiem „cena netto”; VAT i brutto pokazuje koszyk. */
export default function CenaNetto({ kwota, className = "", zlota }: Props) {
  return (
    <span className={className} data-gold={zlota === undefined ? undefined : String(zlota)}>
      {kwota}
      <DopisekNetto />
    </span>
  );
}
