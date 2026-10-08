import type { Metadata } from "next";
import UkladPanelu, { sesjaPanelu } from "@/components/konto/UkladPanelu";
import PlanyKonta from "@/components/konto/PlanyKonta";
import PlanKontaKarta from "@/components/konto/PlanKontaKarta";
import type { StanKonta } from "@/lib/konto";
import { zWorkera } from "@/lib/sesja";

export const metadata: Metadata = {
  title: "Plan i kredyty",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StronaPlanu({ searchParams }: { searchParams?: Promise<{ plan?: string }> }) {
  const ciasteczko = await sesjaPanelu("/panel/plan");
  const { plan } = (await searchParams) ?? {};
  const stan = await zWorkera<StanKonta>("/konto/stan", ciasteczko);
  return (
    <UkladPanelu aktywna="plan" tytul="Plan i kredyty">
      {stan ? (
        <>
          <PlanKontaKarta stan={stan} />
          <PlanyKonta stan={stan} wyroznij={plan} />
        </>
      ) : (
        <p role="alert" className="text-sm text-[var(--color-error)]">Nie udało się wczytać stanu konta. Odśwież stronę albo zaloguj się ponownie.</p>
      )}
    </UkladPanelu>
  );
}
