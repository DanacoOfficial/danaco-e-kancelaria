// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Kreator from "@/app/zgloszenie/Kreator";
import { sesjaPanelu } from "@/components/konto/UkladPanelu";
import type { PozycjaPrzestrzeni, StanKonta } from "@/lib/konto";
import { zWorkera } from "@/lib/sesja";

export const metadata: Metadata = {
  title: "Uruchom analizę",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Zlecenie analizy z interfejsu konta: ten sam kreator i ta sama płatność co na stronie zgłoszenia,
 * z adresem konta i z możliwością dołączenia dokumentów z przestrzeni konta.
 */
export default async function StronaZlecenia() {
  const ciasteczko = await sesjaPanelu("/panel/zlecenie");
  const [stan, przestrzen] = await Promise.all([
    zWorkera<StanKonta>("/konto/stan", ciasteczko),
    zWorkera<{ pozycje: PozycjaPrzestrzeni[] }>("/konto/pliki", ciasteczko),
  ]);
  if (!stan) redirect("/zaloguj?powrot=%2Fpanel%2Fzlecenie");
  return <Kreator konto={{ email: stan.email, pliki: przestrzen?.pozycje ?? [] }} />;
}
