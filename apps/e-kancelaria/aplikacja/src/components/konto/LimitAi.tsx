// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { pobierzStanKonta, type StanKonta } from "@/lib/konto";
import { adresStrefy } from "@/lib/strefa-klienta";

/**
 * Stan zapytań wyszukiwarki AI zalogowanego konta: limit tygodniowy planu, zapytania jednorazowe i kredyty.
 * Saldo kredytów jest pokazywane w kredytach — przelicznik na zapytania zna wyłącznie serwer.
 */
export default function LimitAi({ odswiez = 0 }: { odswiez?: number }) {
  const [stan, setStan] = useState<StanKonta | null>(null);

  useEffect(() => {
    let aktywny = true;
    pobierzStanKonta().then((s) => { if (aktywny) setStan(s); }).catch(() => undefined);
    return () => { aktywny = false; };
  }, [odswiez]);

  if (!stan) return null;
  const { lexAi } = stan;
  const pozostalo = Math.max(0, lexAi.limitTygodniowy - lexAi.wykorzystaneWTygodniu);
  const odnowienie = new Date(lexAi.odnowienieAt).toLocaleDateString("pl-PL", { day: "numeric", month: "long" });

  return (
    <p className="text-xs text-[var(--color-text-secondary)] flex flex-wrap items-center gap-x-3 gap-y-1">
      <Sparkles size={13} className="text-[var(--color-brand-gold)]" aria-hidden="true" />
      {lexAi.limitTygodniowy > 0
        ? <span>Zapytania do asystenta w tym tygodniu: <strong>{pozostalo} z {lexAi.limitTygodniowy}</strong> (odnowienie {odnowienie})</span>
        : <span>Plan bezpłatny: wyszukiwarka z asystentem w ramach dokupionych zapytań i kredytów</span>}
      {lexAi.zapytaniaJednorazowe > 0 && <span>Zapytania jednorazowe: <strong>{lexAi.zapytaniaJednorazowe}</strong></span>}
      <span>Kredyty analityczne: <strong>{lexAi.kredyty}</strong></span>
      <Link href={adresStrefy("/panel/plan")} className="underline text-[var(--color-text-link)]">Plany i kredyty</Link>
    </p>
  );
}
