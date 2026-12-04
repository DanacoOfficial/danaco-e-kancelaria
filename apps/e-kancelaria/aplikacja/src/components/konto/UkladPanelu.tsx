// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PanelNawigacja, { type ZakladkaPanelu } from "./PanelNawigacja";

/** Ciasteczko sesji dla zapytań serwera do Workera; bez sesji — logowanie z powrotem na tę stronę. */
export async function sesjaPanelu(sciezka: string): Promise<string> {
  const sesja = (await cookies()).get("ek_session");
  if (!sesja) redirect(`/zaloguj?powrot=${encodeURIComponent(sciezka)}`);
  return `ek_session=${sesja.value}`;
}

interface Props {
  aktywna: ZakladkaPanelu;
  tytul: string;
  opis?: string;
  children: React.ReactNode;
}

/** Wspólny układ stron interfejsu konta: nagłówek, zakładki panelu, treść. */
export default function UkladPanelu({ aktywna, tytul, opis, children }: Props) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-5xl px-6">
          <h1 className="text-3xl md:text-4xl font-bold font-display mb-1">{tytul}</h1>
          {opis && <p className="text-sm text-[var(--color-text-secondary)] mb-6 max-w-3xl">{opis}</p>}
          <PanelNawigacja aktywna={aktywna} />
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
