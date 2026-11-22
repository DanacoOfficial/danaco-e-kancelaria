// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, FileText, Loader2, StickyNote, Trash2, Upload, Library, Save } from "lucide-react";
import {
  WORKER_URL_KONTA, czytelnyRozmiar, pobierzStanKonta, procentPrzestrzeni, zadanieKonta,
  type AnalizaWPrzestrzeni, type PozycjaPrzestrzeni, type StanKonta,
} from "@/lib/konto";

const RODZAJE: Record<PozycjaPrzestrzeni["rodzaj"], string> = {
  plik: "Plik",
  notatka: "Notatka",
  "eksport-lex": "Eksport z bazy LEX",
};

const dataPl = (ts: number) => new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
const POLE = "w-full rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3 text-sm";

interface Wczytane {
  stan: StanKonta | null;
  pozycje: PozycjaPrzestrzeni[];
  analizy: AnalizaWPrzestrzeni[];
}

async function wczytaj(): Promise<Wczytane> {
  const [stan, w] = await Promise.all([
    pobierzStanKonta(),
    zadanieKonta<{ pozycje: PozycjaPrzestrzeni[]; analizy: AnalizaWPrzestrzeni[] }>("/konto/pliki"),
  ]);
  return { stan, pozycje: w.pozycje, analizy: w.analizy };
}

/** Przestrzeń konta: wgrywanie plików, notatki, eksporty z bazy LEX i analizy zachowane w przestrzeni. */
export default function MojePliki() {
  const [stan, setStan] = useState<StanKonta | null>(null);
  const [pozycje, setPozycje] = useState<PozycjaPrzestrzeni[] | null>(null);
  const [analizy, setAnalizy] = useState<AnalizaWPrzestrzeni[]>([]);
  const [trwa, setTrwa] = useState<string | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [notatka, setNotatka] = useState<{ id: string | null; tytul: string; tresc: string } | null>(null);
  const pole = useRef<HTMLInputElement>(null);

  const zastosuj = useCallback((d: Wczytane) => {
    setStan(d.stan);
    setPozycje(d.pozycje);
    setAnalizy(d.analizy);
  }, []);

  const odswiez = useCallback(async () => {
    try {
      zastosuj(await wczytaj());
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Nie udało się wczytać przestrzeni konta.");
    }
  }, [zastosuj]);

  useEffect(() => {
    let aktywny = true;
    wczytaj()
      .then((d) => { if (aktywny) zastosuj(d); })
      .catch((e) => { if (aktywny) setBlad(e instanceof Error ? e.message : "Nie udało się wczytać przestrzeni konta."); });
    return () => { aktywny = false; };
  }, [zastosuj]);

  const wykonaj = async (opis: string, czynnosc: () => Promise<void>) => {
    setTrwa(opis);
    setBlad(null);
    try {
      await czynnosc();
      await odswiez();
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Operacja nie powiodła się.");
      // Część plików mogła się zapisać mimo błędu pozostałych: lista musi je pokazać.
      try { zastosuj(await wczytaj()); } catch { /* komunikat o błędzie operacji zostaje */ }
    } finally {
      setTrwa(null);
    }
  };

  const wgraj = (pliki: FileList | null) => {
    if (!pliki?.length) return;
    void wykonaj("Wgrywam pliki…", async () => {
      const bledy: string[] = [];
      for (const plik of Array.from(pliki).slice(0, 10)) {
        const fd = new FormData();
        fd.append("file", plik);
        try {
          await zadanieKonta("/konto/pliki", { method: "POST", body: fd });
        } catch (e) {
          bledy.push(`${plik.name}: ${e instanceof Error ? e.message : "błąd"}`);
        }
      }
      if (pole.current) pole.current.value = "";
      if (bledy.length) throw new Error(bledy.join(" · "));
    });
  };

  const usun = (p: PozycjaPrzestrzeni) => {
    // Usunięcie jest nieodwracalne, a przycisk leży tuż przy „Pobierz” — bez pytania łatwo o pomyłkę (zwłaszcza na telefonie).
    if (!window.confirm(`Usunąć „${p.nazwa}” z przestrzeni konta? Tej operacji nie można cofnąć.`)) return;
    return wykonaj("Usuwam…", async () => {
      await zadanieKonta(`/konto/pliki/${p.id}/usun`, { method: "POST" });
    });
  };

  const otworzNotatke = async (p: PozycjaPrzestrzeni | null) => {
    if (!p) { setNotatka({ id: null, tytul: "", tresc: "" }); return; }
    setTrwa("Wczytuję notatkę…");
    setBlad(null);
    try {
      const res = await fetch(`${WORKER_URL_KONTA}/konto/pliki/${p.id}/pobierz`, { credentials: "include", cache: "no-store" });
      // Pusty edytor po błędzie odczytu pozwoliłby nadpisać zapisaną notatkę.
      if (!res.ok) {
        setBlad("Nie udało się wczytać notatki. Spróbuj ponownie.");
        return;
      }
      const tekst = await res.text();
      const tresc = tekst.startsWith(`${p.nazwa}\n\n`) ? tekst.slice(p.nazwa.length + 2) : tekst;
      setNotatka({ id: p.id, tytul: p.nazwa, tresc });
    } catch {
      setBlad("Błąd połączenia. Spróbuj ponownie.");
    } finally {
      setTrwa(null);
    }
  };

  const zapiszNotatke = () => {
    if (!notatka) return;
    void wykonaj("Zapisuję notatkę…", async () => {
      const sciezka = notatka.id ? `/konto/notatki/${notatka.id}` : "/konto/notatki";
      await zadanieKonta(sciezka, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tytul: notatka.tytul, tresc: notatka.tresc }),
      });
      setNotatka(null);
    });
  };

  const zwolnijAnalize = (a: AnalizaWPrzestrzeni) => wykonaj("Zwalniam miejsce…", async () => {
    await zadanieKonta(`/konto/sprawy/${a.id}/zwolnij`, { method: "POST" });
  });

  const procent = stan ? procentPrzestrzeni(stan.przestrzen.zajeteB, stan.przestrzen.limitB) : 0;

  return (
    <div className="space-y-6">
      {stan && (
        <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <p className="font-semibold">Zajęte {czytelnyRozmiar(stan.przestrzen.zajeteB)} z {czytelnyRozmiar(stan.przestrzen.limitB)} ({stan.plan.nazwa})</p>
            <Link href="/panel/plan" className="text-sm underline text-[var(--color-text-link)]">Więcej miejsca</Link>
          </div>
          <div className="h-2 rounded-full bg-[var(--color-bg-surface-2)] overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={procent} aria-label="Zajęta przestrzeń konta">
            <div className={`h-full ${stan.przestrzen.przekroczona ? "bg-[var(--color-error)]" : "bg-[var(--color-brand-primary)]"}`} style={{ width: `${procent}%` }} />
          </div>
          <p className="text-xs text-[var(--color-text-muted)] mt-2">
            Treści w przestrzeni przechowujemy w ramach konta i jego limitu — do czasu, gdy je usuniesz albo usuniesz konto.
            Pojedynczy plik: do 20 MB (PDF, JPEG, PNG, DOC, DOCX, TXT).
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold cursor-pointer">
          <Upload size={16} aria-hidden="true" /> Wgraj pliki
          <input ref={pole} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.txt" className="sr-only" onChange={(e) => wgraj(e.target.files)} disabled={!!trwa} />
        </label>
        <button type="button" onClick={() => void otworzNotatke(null)} disabled={!!trwa}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-semibold disabled:opacity-60">
          <StickyNote size={16} aria-hidden="true" /> Nowa notatka
        </button>
        <Link href="/panel/baza-lex" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-semibold">
          <Library size={16} aria-hidden="true" /> Zapisz treść z bazy LEX
        </Link>
      </div>

      {trwa && <p className="text-sm" role="status"><Loader2 size={14} className="inline animate-spin mr-2" />{trwa}</p>}
      {blad && <p role="alert" className="text-sm text-[var(--color-error)]">{blad}</p>}

      {notatka && (
        <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-brand-primary)]/30 p-5 space-y-3">
          <h2 className="font-semibold">{notatka.id ? "Edycja notatki" : "Nowa notatka"}</h2>
          <label className="block text-sm font-medium">
            Tytuł
            <input value={notatka.tytul} onChange={(e) => setNotatka({ ...notatka, tytul: e.target.value })} maxLength={200} className={`mt-1 ${POLE}`} />
          </label>
          <label className="block text-sm font-medium">
            Treść
            <textarea value={notatka.tresc} onChange={(e) => setNotatka({ ...notatka, tresc: e.target.value })} rows={10} className={`mt-1 ${POLE}`} />
          </label>
          <div className="flex gap-3">
            <button type="button" onClick={zapiszNotatke} disabled={!!trwa || !notatka.tresc.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold disabled:opacity-60">
              <Save size={15} aria-hidden="true" /> Zapisz
            </button>
            <button type="button" onClick={() => setNotatka(null)} className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm">Anuluj</button>
          </div>
        </div>
      )}

      <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
        <h2 className="text-lg font-bold font-display mb-4">Pliki, notatki i eksporty</h2>
        {pozycje === null ? (
          <p className="text-sm text-[var(--color-text-muted)]"><Loader2 size={14} className="inline animate-spin mr-2" />Wczytuję…</p>
        ) : pozycje.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">Przestrzeń jest pusta. Wgraj dokumenty sprawy albo zapisz przepis czy orzeczenie z bazy LEX.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border-subtle)] -mx-6">
            {pozycje.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0 flex items-start gap-2">
                  {p.rodzaj === "notatka" ? <StickyNote size={16} className="mt-0.5 shrink-0 text-[var(--color-brand-gold)]" aria-hidden="true" />
                    : <FileText size={16} className="mt-0.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.nazwa}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {RODZAJE[p.rodzaj]} · {czytelnyRozmiar(p.rozmiar)} · {dataPl(p.created_at)}
                      {p.zrodlo?.etykieta ? ` · ${p.zrodlo.etykieta}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {p.rodzaj === "notatka" && (
                    <button type="button" onClick={() => void otworzNotatke(p)} disabled={!!trwa} className="underline text-[var(--color-text-secondary)]">Edytuj</button>
                  )}
                  <a href={`${WORKER_URL_KONTA}/konto/pliki/${p.id}/pobierz`} className="inline-flex items-center gap-1 underline text-[var(--color-text-link)]">
                    <Download size={14} aria-hidden="true" /> Pobierz
                  </a>
                  <button type="button" onClick={() => void usun(p)} disabled={!!trwa} className="inline-flex items-center gap-1 text-red-700 underline disabled:opacity-60">
                    <Trash2 size={14} aria-hidden="true" /> Usuń
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {analizy.length > 0 && (
        <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
          <h2 className="text-lg font-bold font-display mb-1">Analizy w przestrzeni konta</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            Zwolnienie miejsca nie usuwa analizy od razu: jej treść zostaje jeszcze przez 30 dni.
          </p>
          <ul className="divide-y divide-[var(--color-border-subtle)] -mx-6">
            {analizy.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-sm">
                <Link href={`/wynik/${a.id}`} className="font-medium underline">Analiza z {dataPl(a.created_at)}</Link>
                <span className="text-xs text-[var(--color-text-muted)]">{czytelnyRozmiar(a.konto_bajty)} · zachowana {dataPl(a.konto_zachowane_at)}</span>
                <button type="button" onClick={() => void zwolnijAnalize(a)} disabled={!!trwa} className="underline text-[var(--color-text-secondary)] disabled:opacity-60">Zwolnij miejsce</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
