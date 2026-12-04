// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { FORMY_KONSULTACJI } from "@/data/czas-realizacji";
import { bladFormularzaTerminu, nazwaFormy, terminyDoWyslania } from "../walidacja-terminu";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

interface Stan {
  status: string;
  terminy_klienta: string[];
  termin: string | null;
  forma: string | null;
  dostep_do: number;
  odpowiedz_do: number;
}

const STATUSY: Record<string, string> = {
  oczekuje_na_potwierdzenie: "Czekamy na potwierdzenie dostępności eksperta",
  potwierdzona: "Ekspert potwierdził dostępność",
  termin_zaproponowany: "Propozycja terminu przekazana ekspertowi",
  termin_ustalony: "Termin ustalony",
  zakonczona: "Konsultacja zakończona",
};

export default function TerminKonsultacjiPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <TerminKonsultacji />
    </Suspense>
  );
}

/** Umówienie terminu opłaconej konsultacji eksperckiej (link z maila po zakupie). */
function TerminKonsultacji() {
  const sprawa = useParams<{ id: string }>()?.id ?? "";
  const token = useSearchParams()?.get("token") ?? "";
  const [stan, setStan] = useState<Stan | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [terminy, setTerminy] = useState(["", "", ""]);
  const [forma, setForma] = useState("pisemna");
  const [telefon, setTelefon] = useState("");
  const [uwagi, setUwagi] = useState("");
  const [wysylanie, setWysylanie] = useState(false);
  const wTrakcie = useRef(false);

  const wczytaj = () => {
    fetch(`${WORKER_URL}/konsultacje/${sprawa}?token=${encodeURIComponent(token)}`, { credentials: "include" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Nie udało się otworzyć konsultacji.");
        setStan(d as Stan);
      })
      .catch((e: Error) => setBlad(e.message));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- wczytanie raz dla sprawy z adresu
  useEffect(() => { if (sprawa) wczytaj(); }, [sprawa, token]);

  const wyslij = async () => {
    if (wTrakcie.current) return;
    const bladDanych = bladFormularzaTerminu({ terminy, forma, telefon });
    if (bladDanych) {
      setBlad(bladDanych);
      return;
    }
    wTrakcie.current = true;
    setWysylanie(true);
    setBlad(null);
    try {
      const wybrane = terminyDoWyslania(terminy);
      const r = await fetch(`${WORKER_URL}/konsultacje/${sprawa}/termin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ token, terminy: wybrane, forma, telefon, uwagi }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Nie udało się zapisać terminu.");
      wczytaj();
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia. Spróbuj ponownie.");
    } finally {
      wTrakcie.current = false;
      setWysylanie(false);
    }
  };

  const ustalony = stan?.status === "termin_ustalony" || stan?.status === "zakonczona";
  const zaproponowany = stan?.status === "termin_zaproponowany";

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-narrow)] px-6">
          <h1 className="text-3xl font-bold mb-2 font-display">Konsultacja ekspercka</h1>
          {!stan && !blad && <p className="text-sm text-[var(--color-text-muted)]"><Loader2 size={14} className="inline animate-spin mr-2" />Wczytuję…</p>}
          {stan && (
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 space-y-5">
              <p className="text-sm"><strong>{STATUSY[stan.status] ?? stan.status}</strong></p>
              {stan.termin && (
                <p className="text-sm">Termin: {new Date(stan.termin).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })} ({nazwaFormy(stan.forma)})</p>
              )}
              <p className="text-xs text-[var(--color-text-muted)]">
                Dostęp do eksperta do {new Date(stan.dostep_do).toLocaleDateString("pl-PL")}.
              </p>
              {zaproponowany && stan.terminy_klienta.length > 0 && (
                <div>
                  <h2 className="text-sm font-medium mb-1">Przesłane propozycje</h2>
                  <ul className="list-disc pl-5 text-sm space-y-0.5">
                    {stan.terminy_klienta.map((t) => (
                      <li key={t}>{new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}</li>
                    ))}
                  </ul>
                  {stan.forma && <p className="text-sm mt-1">Forma: {nazwaFormy(stan.forma)}</p>}
                </div>
              )}
              {!ustalony && !zaproponowany && (
                <>
                  <fieldset className="flex flex-wrap gap-3">
                    <legend className="text-sm font-medium mb-1">Forma konsultacji</legend>
                    {FORMY_KONSULTACJI.map((f) => (
                      <label key={f.id} className="flex items-center gap-2 text-sm">
                        <input type="radio" name="forma" value={f.id} checked={forma === f.id} onChange={() => setForma(f.id)} />
                        {f.nazwa}
                      </label>
                    ))}
                  </fieldset>
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium mb-1">
                      {forma === "pisemna" ? "Preferowane terminy kontaktu (opcjonalnie, do trzech)" : "Proponowane terminy rozmowy (do trzech)"}
                    </legend>
                    {terminy.map((t, i) => (
                      <label key={i} className="block">
                        <span className="sr-only">Propozycja terminu {i + 1}</span>
                        <input type="datetime-local" value={t}
                          onChange={(e) => setTerminy((p) => p.map((x, j) => (j === i ? e.target.value : x)))}
                          className="block w-full rounded-xl border border-[var(--color-border-default)] p-2 text-sm" />
                      </label>
                    ))}
                  </fieldset>
                  {forma === "telefon" && (
                    <label className="block text-sm">Numer telefonu
                      <input type="tel" required value={telefon} onChange={(e) => setTelefon(e.target.value)}
                        className="mt-1 block w-full rounded-xl border border-[var(--color-border-default)] p-2" />
                    </label>
                  )}
                  <label className="block text-sm">Uwagi dla eksperta (opcjonalnie)
                    <textarea value={uwagi} onChange={(e) => setUwagi(e.target.value)} rows={4} maxLength={2000}
                      className="mt-1 block w-full rounded-xl border border-[var(--color-border-default)] p-2" />
                  </label>
                  <button type="button" onClick={wyslij} disabled={wysylanie}
                    className="w-full px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold disabled:opacity-60">
                    {wysylanie ? <><Loader2 size={16} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Wysyłam…</span></> : "Wyślij propozycję terminu"}
                  </button>
                </>
              )}
            </div>
          )}
          {blad && <p role="alert" className="mt-4 text-sm text-red-700">{blad}</p>}
        </div>
      </main>
      <Footer />
    </>
  );
}
