// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Loader2, Download } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { KATEGORIE_LEXARENY, WORKER_URL } from "@/lib/produkty";

interface Dostep {
  pakiet: string;
  sesjiLimit: number;
  rundLimit: number;
  dostepDo: number;
  aktywny: boolean;
  sesje: Array<{ id: string; kategoria: string; status: string; rundy: number; created_at: number }>;
}

interface Wpis { rola: "uzytkownik" | "sedzia" | "przeciwnik"; tresc: string }

interface Sesja {
  id: string;
  status: string;
  rundy: number;
  rundLimit: number;
  transkrypt: Wpis[];
  raport: {
    ocena?: { scoring: number; uzasadnienieScoringu: string; ryzyka: Array<{ tytul: string; opis: string }> };
    skrypt?: { pytania: unknown[] };
  } | null;
}

const bezSubskrypcji = () => () => undefined;

const ETYKIETY: Record<Wpis["rola"], string> = { uzytkownik: "Ty", sedzia: "Sędzia", przeciwnik: "Pełnomocnik przeciwnika" };
const MIN_BRIEF = 200;

export default function LexArenaDostepPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Dostep />
    </Suspense>
  );
}

/** Symulator rozprawy w trybie tekstowym: opis sprawy, rundy pytań sędziego i przeciwnika, raport w PDF. */
function Dostep() {
  const { id } = useParams<{ id: string }>();
  const parametry = useSearchParams();
  // Token z odsyłacza przechodzi do sessionStorage i znika z adresu, jak na stronie wyniku: adres strony
  // trafia do historii, dzienników i tagów analitycznych (uwaga P3 audytu).
  const tokenZAdresu = parametry?.get("token") ?? "";
  const kluczTokenu = `lexarena_token_${id}`;
  const tokenZapisany = useSyncExternalStore(
    bezSubskrypcji,
    () => { try { return sessionStorage.getItem(kluczTokenu) ?? ""; } catch { return ""; } },
    () => "",
  );
  const token = tokenZAdresu || tokenZapisany;
  useEffect(() => {
    if (!tokenZAdresu) return;
    try {
      sessionStorage.setItem(kluczTokenu, tokenZAdresu);
      const adres = new URL(window.location.href);
      adres.searchParams.delete("token");
      window.history.replaceState(null, "", `${adres.pathname}${adres.search}${adres.hash}`);
    } catch { /* magazyn niedostępny: token zostaje w adresie */ }
  }, [kluczTokenu, tokenZAdresu]);
  const sesjaZAdresu = parametry?.get("sesja") ?? "";
  const [dostep, setDostep] = useState<Dostep | null>(null);
  const [sesja, setSesja] = useState<Sesja | null>(null);
  const [kategoria, setKategoria] = useState("");
  const [brief, setBrief] = useState("");
  const [odpowiedz, setOdpowiedz] = useState("");
  const [trwa, setTrwa] = useState<string | null>(null);
  const [blad, setBlad] = useState<string | null>(null);

  const wczytajDostep = useCallback(async () => {
    const res = await fetch(`${WORKER_URL}/lexarena/dostep/${id}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) throw new Error(res.status === 404 ? "Nie znaleziono dostępu. Użyj odsyłacza z wiadomości o zamówieniu." : "Nie udało się odczytać dostępu.");
    setDostep((await res.json()) as Dostep);
  }, [id, token]);

  const wczytajSesje = useCallback(async (sesjaId: string) => {
    const res = await fetch(`${WORKER_URL}/lexarena/sesje/${sesjaId}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Nie udało się odczytać sesji.");
    setSesja((await res.json()) as Sesja);
  }, [token]);

  useEffect(() => {
    if (!id || !token) return;
    let aktywny = true;
    const odczyt = (adres: string) => fetch(`${WORKER_URL}${adres}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
    odczyt(`/lexarena/dostep/${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(res.status === 404 ? "Nie znaleziono dostępu. Użyj odsyłacza z wiadomości o zamówieniu." : "Nie udało się odczytać dostępu.");
        const d = (await res.json()) as Dostep;
        if (aktywny) setDostep(d);
        if (!sesjaZAdresu) return;
        const s = await odczyt(`/lexarena/sesje/${sesjaZAdresu}`);
        if (s.ok && aktywny) setSesja((await s.json()) as Sesja);
      })
      .catch((e: Error) => { if (aktywny) setBlad(e.message); });
    return () => { aktywny = false; };
  }, [id, token, sesjaZAdresu]);

  const wywolaj = async (sciezka: string, tresc: unknown, opis: string) => {
    setTrwa(opis);
    setBlad(null);
    try {
      const res = await fetch(`${WORKER_URL}${sciezka}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...(tresc as object) }) });
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(d.error || "Operacja nie powiodła się. Spróbuj ponownie.");
      return d;
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia.");
      return null;
    } finally {
      setTrwa(null);
    }
  };

  const rozpocznij = async () => {
    const d = await wywolaj("/lexarena/sesje", { zamowienie: id, kategoria, brief }, "Zakładam sesję i wyszukuję przepisy…") as { sesjaId?: string } | null;
    if (!d?.sesjaId) return;
    const pierwsza = await wywolaj(`/lexarena/sesje/${d.sesjaId}/tura`, {}, "Sędzia w symulacji przygotowuje pierwsze pytanie (do minuty)…");
    await wczytajSesje(d.sesjaId).catch(() => undefined);
    await wczytajDostep().catch(() => undefined);
    return pierwsza;
  };

  const kolejnaRunda = async () => {
    if (!sesja) return;
    const d = await wywolaj(`/lexarena/sesje/${sesja.id}/tura`, { odpowiedz }, "Sędzia w symulacji przygotowuje kolejne pytanie (do minuty)…");
    if (d) setOdpowiedz("");
    await wczytajSesje(sesja.id).catch(() => undefined);
  };

  const przygotujRaport = async () => {
    if (!sesja) return;
    for (const krok of [1, 2]) {
      const d = await wywolaj(`/lexarena/sesje/${sesja.id}/raport`, { krok }, `Generuję raport (krok ${krok} z 2, do minuty)…`);
      if (!d) break;
    }
    await wczytajSesje(sesja.id).catch(() => undefined);
    await wczytajDostep().catch(() => undefined);
  };

  const gotowy = sesja?.status === "raport_gotowy";
  const wToku = sesja?.status === "w_toku";
  const koniecRund = !!sesja && sesja.rundy >= sesja.rundLimit;
  const oczekujeNaOdpowiedz = !!sesja && sesja.transkrypt.length > 0 && sesja.transkrypt[sesja.transkrypt.length - 1].rola !== "uzytkownik";
  const mozeNowaSesja = !!dostep && dostep.aktywny && dostep.sesje.length < dostep.sesjiLimit;

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-narrow)] px-6">
          <h1 className="text-3xl font-bold mb-2 font-display">LexArena</h1>
          {dostep && (
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">
              Sesje: {dostep.sesje.length} z {dostep.sesjiLimit} · do {dostep.rundLimit} rund w sesji · dostęp do {new Date(dostep.dostepDo).toLocaleDateString("pl-PL")}
              {!dostep.aktywny && " (wygasł)"}
            </p>
          )}
          {!token && <p role="alert" className="text-sm text-red-700">Odsyłacz jest niekompletny. Użyj odsyłacza z wiadomości o zamówieniu.</p>}
          {blad && <p role="alert" className="mb-4 text-sm text-red-700">{blad}</p>}
          {token && !dostep && !blad && <p role="status" className="mb-4 text-sm"><Loader2 size={14} className="inline animate-spin mr-2" aria-hidden="true" />Wczytuję dostęp…</p>}
          {trwa && <p className="mb-4 text-sm"><Loader2 size={14} className="inline animate-spin mr-2" />{trwa}</p>}

          {dostep && !sesja && (
            <div className="space-y-6">
              {dostep.sesje.length > 0 && (
                <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">Twoje sesje</p>
                  <ul className="space-y-1 text-sm">
                    {dostep.sesje.map((s) => (
                      <li key={s.id}>
                        <button type="button" className="underline text-[var(--color-text-link)]" onClick={() => wczytajSesje(s.id).catch((e: Error) => setBlad(e.message))}>
                          {new Date(s.created_at).toLocaleString("pl-PL")} — {s.status === "raport_gotowy" ? "raport gotowy" : s.status === "w_toku" ? "w toku" : "zakończona"}, rund: {s.rundy}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {mozeNowaSesja && (
                <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4">
                  <h2 className="font-semibold">Nowa sesja</h2>
                  <label className="block text-sm font-medium">
                    Rodzaj sprawy
                    <select value={kategoria} onChange={(e) => setKategoria(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm">
                      <option value="">Wybierz…</option>
                      {KATEGORIE_LEXARENY.map((k) => <option key={k.id} value={k.id}>{k.etykieta}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Opis sprawy (pozew, nakaz zapłaty, sprzeciw albo streszczenie akt)
                    <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={9} maxLength={20000}
                      className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm"
                      placeholder="Strony, żądania, dowody, etap postępowania, terminy. Wklej treść pisma albo opisz sprawę własnymi słowami." />
                    <span className="text-xs text-[var(--color-text-muted)]">{brief.trim().length} / min. {MIN_BRIEF} znaków</span>
                  </label>
                  <button type="button" onClick={rozpocznij} disabled={!!trwa || !kategoria || brief.trim().length < MIN_BRIEF}
                    className="px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm disabled:opacity-60">
                    Rozpocznij sesję
                  </button>
                </div>
              )}
              {!mozeNowaSesja && dostep.sesje.length >= dostep.sesjiLimit && <p className="text-sm text-[var(--color-text-secondary)]">Wykorzystano wszystkie sesje pakietu.</p>}
            </div>
          )}

          {sesja && (
            <div className="space-y-4">
              <button type="button" className="text-sm underline text-[var(--color-text-link)]" onClick={() => { setSesja(null); wczytajDostep().catch(() => undefined); }}>← Wróć do listy sesji</button>
              <p className="text-xs text-[var(--color-text-muted)]">Runda {sesja.rundy} z {sesja.rundLimit}</p>
              <ol className="space-y-3">
                {sesja.transkrypt.map((w, i) => (
                  <li key={i} className={`rounded-xl border p-4 text-sm ${w.rola === "uzytkownik" ? "border-[var(--color-brand-primary)]/30 bg-[var(--color-bg-brand-subtle)]" : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"}`}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-1">{ETYKIETY[w.rola]}</p>
                    <p className="whitespace-pre-wrap">{w.tresc}</p>
                  </li>
                ))}
              </ol>

              {wToku && oczekujeNaOdpowiedz && !koniecRund && (
                <div className="space-y-3">
                  <label className="block text-sm font-medium">
                    Twoja odpowiedź
                    <textarea value={odpowiedz} onChange={(e) => setOdpowiedz(e.target.value)} rows={5} maxLength={5000}
                      className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm" />
                  </label>
                  <button type="button" onClick={kolejnaRunda} disabled={!!trwa || odpowiedz.trim().length < 3}
                    className="px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm disabled:opacity-60">
                    Wyślij odpowiedź
                  </button>
                </div>
              )}
              {wToku && sesja.rundy === 0 && !trwa && (
                <button type="button" onClick={async () => { await wywolaj(`/lexarena/sesje/${sesja.id}/tura`, {}, "Sędzia w symulacji przygotowuje pierwsze pytanie (do minuty)…"); await wczytajSesje(sesja.id).catch(() => undefined); }}
                  className="px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">Pobierz pierwsze pytanie</button>
              )}
              {koniecRund && wToku && <p className="text-sm text-[var(--color-text-secondary)]">Wykorzystano wszystkie rundy sesji. Zakończ sesję, aby przygotować raport.</p>}
              {(wToku || sesja.status === "zakonczona") && sesja.transkrypt.some((w) => w.rola === "uzytkownik") && (
                <button type="button" onClick={przygotujRaport} disabled={!!trwa}
                  className="px-6 py-3 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] font-semibold text-sm disabled:opacity-60">
                  {sesja.status === "zakonczona" ? "Wznów przygotowanie raportu" : "Zakończ sesję i przygotuj raport"}
                </button>
              )}

              {gotowy && sesja.raport?.ocena && (
                <div className="rounded-[var(--radius-card)] border border-[var(--color-brand-primary)]/30 bg-[var(--color-bg-surface)] p-6 space-y-3">
                  <p className="text-2xl font-bold font-display">Scoring szans: {sesja.raport.ocena.scoring} / 100</p>
                  <p className="text-sm">{sesja.raport.ocena.uzasadnienieScoringu}</p>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {sesja.raport.ocena.ryzyka.map((r, i) => <li key={i}><strong>{r.tytul}.</strong> {r.opis}</li>)}
                  </ul>
                  <a href={`/api/lexarena/raport?id=${sesja.id}&token=${encodeURIComponent(token)}`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">
                    <Download size={16} />Pobierz raport (PDF)
                  </a>
                </div>
              )}
              <p className="text-xs text-[var(--color-text-muted)]">LexArena jest narzędziem przygotowawczym.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
