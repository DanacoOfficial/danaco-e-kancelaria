import type { Metadata } from "next";
import UkladPanelu, { sesjaPanelu } from "@/components/konto/UkladPanelu";
import MojePliki from "@/components/konto/MojePliki";

export const metadata: Metadata = {
  title: "Moje pliki",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StronaPlikow() {
  await sesjaPanelu("/panel/pliki");
  return (
    <UkladPanelu
      aktywna="pliki"
      tytul="Moje pliki"
      opis="Własne repozytorium plików konta: dokumenty spraw, notatki i treści zapisane z bazy LEX. Pliki stąd dołączysz do zlecenia analizy."
    >
      <MojePliki />
    </UkladPanelu>
  );
}
