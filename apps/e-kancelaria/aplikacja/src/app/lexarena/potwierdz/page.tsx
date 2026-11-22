// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useParametrAdresu } from "@/hooks/useParametrAdresu";
import { potwierdzZapisListy, type WynikPotwierdzenia } from "./potwierdzenie";

const KOMUNIKATY: Record<WynikPotwierdzenia, string> = {
  potwierdzona: "Adres potwierdzony — jesteś na liście oczekujących LexArena z rabatem 40% na pierwszą sesję.",
  nieprawidlowy: "Odsyłacz potwierdzający jest nieprawidłowy albo nieaktualny. Zapisz się ponownie na stronie LexArena.",
  blad: "Nie udało się potwierdzić zapisu. Spróbuj ponownie za chwilę.",
};

/** Strona z odsyłacza w wiadomości: zapis na listę potwierdza dopiero kliknięcie przycisku (skaner poczty go nie wykona). */
export default function PotwierdzenieListyPage() {
  const token = useParametrAdresu("token") ?? "";
  const [trwa, setTrwa] = useState(false);
  const [wynik, setWynik] = useState<WynikPotwierdzenia | null>(null);

  const potwierdz = async () => {
    setTrwa(true);
    setWynik(await potwierdzZapisListy(token));
    setTrwa(false);
  };

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-narrow)] px-6">
          <h1 className="text-3xl font-bold mb-4 font-display">Potwierdzenie zapisu na listę LexArena</h1>
          {wynik ? (
            <p role={wynik === "potwierdzona" ? "status" : "alert"} className="text-base mb-6">{KOMUNIKATY[wynik]}</p>
          ) : (
            <>
              <p className="text-base text-[var(--color-text-secondary)] mb-6">
                Kliknij, aby potwierdzić, że ten adres e-mail należy do Ciebie i chcesz być na liście wcześniejszego dostępu z rabatem 40%.
              </p>
              <button type="button" onClick={() => void potwierdz()} disabled={trwa || !token}
                className="px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold disabled:opacity-60">
                {trwa ? <><Loader2 size={16} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Potwierdzam…</span></> : "Potwierdzam zapis"}
              </button>
            </>
          )}
          <p className="mt-6 text-sm"><Link href="/lexarena" className="underline">Strona LexArena</Link></p>
        </div>
      </main>
      <Footer />
    </>
  );
}
