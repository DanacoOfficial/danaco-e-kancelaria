// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import UkladPanelu, { sesjaPanelu } from "@/components/konto/UkladPanelu";
import PlanyKonta from "@/components/konto/PlanyKonta";
import PlanKontaKarta from "@/components/konto/PlanKontaKarta";
import PakietyKredytowB2B from "@/components/konto/PakietyKredytowB2B";
import ZamowienieEksportu from "@/components/konto/ZamowienieEksportu";
import type { StanKonta } from "@/lib/konto";
import { zWorkera } from "@/lib/sesja";

export const metadata: Metadata = {
  title: "Mój profil",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StronaPlanu({ searchParams }: { searchParams?: Promise<{ plan?: string }> }) {
  const ciasteczko = await sesjaPanelu("/panel/plan");
  const { plan } = (await searchParams) ?? {};
  const stan = await zWorkera<StanKonta>("/konto/stan", ciasteczko);
  return (
    <UkladPanelu aktywna="plan" tytul="Mój profil">
      {stan ? (
        <>
          <PlanKontaKarta stan={stan} />
          <PlanyKonta stan={stan} wyroznij={plan} />
          <PakietyKredytowB2B email={stan.email} />
          <ZamowienieEksportu email={stan.email} />
        </>
      ) : (
        <p role="alert" className="text-sm text-[var(--color-error)]">Nie udało się wczytać stanu konta. Odśwież stronę albo zaloguj się ponownie.</p>
      )}
    </UkladPanelu>
  );
}
