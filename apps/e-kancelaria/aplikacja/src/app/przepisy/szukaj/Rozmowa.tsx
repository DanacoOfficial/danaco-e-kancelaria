// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, SkipForward, CornerDownLeft, CheckCircle2, AlertTriangle } from "lucide-react";
import Zastrzezenie from "./Zastrzezenie";
import type { OpisStrony, WynikSzukania, ZakresSzukania } from "@/lib/przepisy";

// Okno rozmowy nad wyszukiwarką bazy Danaco LEX.
//
// Czym różni się od poprzedniego pola tekstowego:
//  * historia NIE JEST kasowana — każda tura zostaje w oknie, więc widać, o co
//    użytkownik pytał i co model z tym zrobił,
//  * jest POLE KONTYNUACJI — bez niego użytkownik nie ma gdzie odpowiedzieć,
//  * pytanie doprecyzowujące ma opcje do kliknięcia, pole własne i ZAWSZE
//    przycisk „Szukaj mimo to",
//  * powód zakończenia jest zawsze wypisany, a nie ukryty w dzienniku.

type Ramka = Record<string, unknown> & { typ: string };

interface Wpis {
  rola: "uzytkownik" | "system" | "model";
  tresc: string;
  szczegol?: string;
  czas: string;
}

interface Pytanie {
  id_pytania: string;
  tresc: string;
  opcje: Array<{ wartosc: string; etykieta: string; skutek: string }>;
  czym_zmienia: string;
  numer_pytania: number;
}

interface Sekcja {
  zdanie: string;
  przypisy?: Array<{ nr: number; trafienie: string }>;
}

interface Analiza {
  sekcje: {
    ustalenie: Sekcja;
    podstawa: Sekcja;
    warunek: Sekcja;
    orzecznictwo: Sekcja & { stanowisko: string };
    luka: { zdanie: string; obecna: boolean };
    kierunek: { zdanie: string; obecna: boolean };
  };
  rejestr_przypisow: Array<{ nr: number; trafienie: string }>;
  wariantowe: boolean;
  budzet_niepelny: boolean;
  zastrzezenie: string;
  walidacja: { u2: string; poprawek: number; naruszenia?: string[] };
  pytania_dalsze?: string[];
}

const KOLEJNOSC_SEKCJI: Array<[keyof Analiza["sekcje"], string]> = [
  ["ustalenie", "Ustalenie"],
  ["podstawa", "Podstawa"],
  ["warunek", "Warunek"],
  ["orzecznictwo", "Orzecznictwo"],
  ["luka", "Czego w bazie nie ma"],
  ["kierunek", "Co zawęzi wynik"],
];

const REPOZYTORIA: ZakresSzukania[] = ["przepisy", "orzecznictwo", "komentarze", "linie"];

/** Opis strony dla repozytorium, ktore jeszcze nie przyszlo ramka. */
function pustyOpis(): OpisStrony {
  return {
    od: 0, ile: 0, zwrocono: 0, dopasowanych_w_oknie: 0, okno_kandydatow: 0,
    okno_wyczerpane: true, wiecej: false, laczna_w_bazie: null, granica_stronicowania: 96,
  };
}

export default function Rozmowa({
  zapytaniePoczatkowe = "",
  onWyniki,
  kolejnoscRepozytoriow,
}: {
  zapytaniePoczatkowe?: string;
  /** Trafienia idą do warstwy kart — okno rozmowy ich nie renderuje. */
  onWyniki?: (w: WynikSzukania) => void;
  /** Kolejność repozytoriów ustala model, nie kod (§ 4 specyfikacji). */
  kolejnoscRepozytoriow?: (k: string[]) => void;
}) {
  const [wpisy, setWpisy] = useState<Wpis[]>([]);
  const [fraza, setFraza] = useState("");
  const [pracuje, setPracuje] = useState(false);
  const [postep, setPostep] = useState<string>("");
  const [pytanie, setPytanie] = useState<Pytanie | null>(null);
  const [wlasnaOdpowiedz, setWlasnaOdpowiedz] = useState("");
  const [analiza, setAnaliza] = useState<Analiza | null>(null);
  const [zakonczenie, setZakonczenie] = useState<string>("");
  const [blad, setBlad] = useState<string>("");
  const idSesji = useRef<string>("");
  const trafienia = useRef<Record<string, Array<Record<string, unknown>>>>({});
  const opisy = useRef<Record<string, OpisStrony>>({});
  const frazaSesji = useRef<string>("");
  const koniec = useRef<HTMLDivElement | null>(null);
  const zaczete = useRef(false);

  const dopisz = useCallback((w: Wpis) => setWpisy((p) => [...p, w]), []);

  useEffect(() => {
    koniec.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [wpisy, postep, pytanie, analiza]);

  const czytajStrumien = useCallback(
    async (res: Response) => {
      const naglowek = res.headers.get("X-Id-Sesji");
      if (naglowek) idSesji.current = naglowek;
      const czytnik = res.body?.getReader();
      if (!czytnik) throw new Error("Brak strumienia odpowiedzi");
      const dekoder = new TextDecoder();
      let ogon = "";

      for (;;) {
        const { done, value } = await czytnik.read();
        if (done) break;
        ogon += dekoder.decode(value, { stream: true });
        const czesci = ogon.split("\n\n");
        ogon = czesci.pop() ?? "";
        for (const czesc of czesci) {
          const linie = czesc.split("\n");
          const dane = linie.find((l) => l.startsWith("data: "));
          if (!dane) continue; // puls albo `retry`
          let r: Ramka;
          try {
            r = JSON.parse(dane.slice(6)) as Ramka;
          } catch {
            continue;
          }
          obsluzRamke(r);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /** Składa kształt `WynikSzukania` z ramek strumienia — warstwa kart (etap E1)
   *  dostaje dokładnie to, czego oczekuje, bez własnego zapytania do API. */
  function zlozWynik(): WynikSzukania {
    const puste: OpisStrony = pustyOpis();
    const w = {
      fraza: frazaSesji.current,
      trasa: "rozmowa",
      przepisy: (trafienia.current.przepisy || []) as never,
      orzecznictwo: (trafienia.current.orzecznictwo || []) as never,
      komentarze: (trafienia.current.komentarze || []) as never,
      linie: (trafienia.current.linie || []) as never,
      stronicowanie: Object.fromEntries(
        REPOZYTORIA.map((r) => [r, opisy.current[r] ?? puste]),
      ) as WynikSzukania["stronicowanie"],
      filtry: {},
      sortowanie: "trafnosc" as const,
      zakresy_pobrane: REPOZYTORIA.filter((r) => trafienia.current[r] !== undefined),
      zakresy_bez_odpowiedzi: [],
      uwaga_o_licznikach:
        "Liczby dotyczą pobranego okna kandydatów, nie całej bazy — wyszukiwanie " +
        "hybrydowe nie daje łącznej liczby trafień.",
    };
    return w as unknown as WynikSzukania;
  }

  function obsluzRamke(r: Ramka) {
    switch (r.typ) {
      case "lex.rozbior": {
        const w = (r.wymiary as Array<{ nazwa: string; wartosc_rozpoznana: string | null }>) || [];
        const rozpoznane = w.filter((x) => x.wartosc_rozpoznana);
        dopisz({
          rola: "system",
          tresc: `Rozbiór zapytania: ${w.length} ${w.length === 1 ? "wątek" : "wątki/wątków"}, rozpoznanych w bazie ${rozpoznane.length}.`,
          szczegol: w
            .map((x) => (x.wartosc_rozpoznana ? `${x.nazwa} → ${x.wartosc_rozpoznana}` : `${x.nazwa} → nierozpoznany`))
            .join(" · "),
          czas: String(r.czas || ""),
        });
        break;
      }
      case "lex.postep_wyszukiwania":
        setPostep(String(r.opis || ""));
        break;
      case "lex.trafienia_czastkowe": {
        const rep = String(r.repozytorium);
        const lista = (r.rekordy as Array<Record<string, unknown>>) || [];
        trafienia.current[rep] = lista;
        const ile = Number(r.liczba_wszystkich_w_repozytorium ?? lista.length);
        opisy.current[rep] = {
          ...pustyOpis(),
          od: Number(r.pokazano_od ?? 0),
          ile: lista.length,
          zwrocono: lista.length,
          dopasowanych_w_oknie: ile,
          okno_kandydatow: ile,
          // `baza` = liczba z całej bazy; `okno` = tylko z pobranego okna.
          // Licznik na karcie ma pokazać zakres, a nie udawać kompletności.
          laczna_w_bazie: r.zakres_liczby === "baza" ? ile : null,
        };
        onWyniki?.(zlozWynik());
        break;
      }
      case "lex.pytanie":
        setPytanie({
          id_pytania: String(r.id_pytania),
          tresc: String(r.tresc),
          opcje: (r.opcje as Pytanie["opcje"]) || [],
          czym_zmienia: String(r.czym_zmienia || ""),
          numer_pytania: Number(r.numer_pytania || 1),
        });
        setPostep("");
        setPracuje(false);
        break;
      case "lex.analiza": {
        const a = r as unknown as Analiza;
        setAnaliza(a);
        if (Array.isArray(r.kolejnosc_repozytoriow)) {
          kolejnoscRepozytoriow?.(r.kolejnosc_repozytoriow as string[]);
        }
        if (a.walidacja.u2 === "przeszla") {
          dopisz({ rola: "model", tresc: "", czas: String(r.czas || "") });
        }
        break;
      }
      case "lex.zakonczono": {
        setZakonczenie(String(r.powod_tekst || ""));
        setPostep("");
        setPracuje(false);
        break;
      }
      case "lex.blad":
        setBlad(String(r.komunikat || "Rozmowa przerwana."));
        setPostep("");
        setPracuje(false);
        break;
    }
  }

  const zacznij = useCallback(
    async (tresc: string) => {
      if (!tresc.trim() || pracuje) return;
      setBlad("");
      setAnaliza(null);
      setZakonczenie("");
      setPytanie(null);
      setPracuje(true);
      frazaSesji.current = tresc;
      trafienia.current = {};
      opisy.current = {};
      dopisz({ rola: "uzytkownik", tresc, czas: new Date().toISOString() });

      // Stan w adresie — pushState, nie replaceState: przycisk „wstecz" ma wracać
      // do poprzedniego kroku rozmowy, a nie wyprowadzać ze strony.
      try {
        const a = new URL(window.location.href);
        a.searchParams.set("q", tresc);
        window.history.pushState({ q: tresc }, "", a.toString());
      } catch { /* adres nie jest warunkiem działania rozmowy */ }

      try {
        const res = await fetch("/api/przepisy/rozmowa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fraza: tresc }),
        });
        if (!res.ok) {
          const d = (await res.json().catch(() => ({}))) as { error?: string };
          setBlad(d.error || `Nie udało się otworzyć rozmowy (kod ${res.status}).`);
          setPracuje(false);
          return;
        }
        await czytajStrumien(res);
      } catch (e) {
        setBlad(`Połączenie przerwane: ${String(e).slice(0, 160)}`);
      } finally {
        setPracuje(false);
      }
    },
    [pracuje, dopisz, czytajStrumien],
  );

  const odpowiedz = useCallback(
    async (ladunek: Record<string, unknown>, opis: string) => {
      setPracuje(true);
      setBlad("");
      setPytanie(null);
      setAnaliza(null);
      setZakonczenie("");
      dopisz({ rola: "uzytkownik", tresc: opis, czas: new Date().toISOString() });
      try {
        const res = await fetch("/api/przepisy/rozmowa/odpowiedz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id_sesji: idSesji.current, ...ladunek }),
        });
        if (!res.ok) {
          const d = (await res.json().catch(() => ({}))) as { error?: string };
          setBlad(d.error || `Odpowiedź nie została przyjęta (kod ${res.status}).`);
          setPracuje(false);
          return;
        }
        await czytajStrumien(res);
      } catch (e) {
        setBlad(`Połączenie przerwane: ${String(e).slice(0, 160)}`);
      } finally {
        setPracuje(false);
      }
    },
    [dopisz, czytajStrumien],
  );

  useEffect(() => {
    if (zapytaniePoczatkowe && !zaczete.current) {
      zaczete.current = true;
      void zacznij(zapytaniePoczatkowe);
    }
  }, [zapytaniePoczatkowe, zacznij]);

  const wPolu = fraza.trim();
  const rozmowaTrwa = wpisy.length > 0;

  return (
    <section aria-label="Rozmowa z bazą Danaco LEX" className="mb-8">
      {/* ── Historia ────────────────────────────────────────────────── */}
      {rozmowaTrwa && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] divide-y divide-[var(--color-border-subtle)]">
          {wpisy.map((w, i) =>
            w.rola === "model" ? null : (
              <div key={i} className="px-5 py-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-1">
                  {w.rola === "uzytkownik" ? "Pytasz" : "Baza"}
                </p>
                <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">{w.tresc}</p>
                {w.szczegol && (
                  <p className="text-sm text-[var(--color-text-secondary)] mt-1 leading-relaxed">{w.szczegol}</p>
                )}
              </div>
            ),
          )}

          {postep && (
            <div
              className="px-5 py-3.5 flex items-center gap-2.5 text-sm text-[var(--color-text-secondary)]"
              aria-live="polite"
            >
              <Loader2 size={16} className="animate-spin shrink-0 text-[var(--color-brand-primary)]" />
              {postep}
            </div>
          )}

          {/* ── Pytanie doprecyzowujące ──────────────────────────────── */}
          {pytanie && (
            <div className="px-5 py-4 bg-[var(--color-brand-50)]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-primary)] mb-1.5">
                Pytanie {pytanie.numer_pytania} z 2
              </p>
              <p className="text-sm font-medium leading-relaxed text-[var(--color-text-primary)]">{pytanie.tresc}</p>
              <p className="text-sm text-[var(--color-text-secondary)] mt-1 leading-relaxed">
                Pytam, bo odpowiedź zmieni zbiór wyników: {pytanie.czym_zmienia}.
              </p>

              <div className="mt-3 flex flex-col gap-2">
                {pytanie.opcje.map((o) => (
                  <button
                    key={o.wartosc}
                    onClick={() =>
                      void odpowiedz(
                        { id_pytania: pytanie.id_pytania, wybrana_opcja: o.wartosc },
                        `${o.etykieta}`,
                      )
                    }
                    className="text-left rounded-[var(--radius-card)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2.5 hover:border-[var(--color-brand-primary)] transition-colors"
                  >
                    <span className="block text-sm font-medium text-[var(--color-text-primary)]">{o.etykieta}</span>
                    <span className="block text-sm text-[var(--color-text-secondary)] mt-0.5">{o.skutek}</span>
                  </button>
                ))}
              </div>

              {/* Pole własne — obok opcji, nigdy zamiast nich. */}
              <div className="mt-3 flex flex-wrap gap-2">
                <label htmlFor="wlasna" className="sr-only">
                  Własna odpowiedź na pytanie doprecyzowujące
                </label>
                <input
                  id="wlasna"
                  value={wlasnaOdpowiedz}
                  onChange={(e) => setWlasnaOdpowiedz(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && wlasnaOdpowiedz.trim()) {
                      void odpowiedz(
                        { id_pytania: pytanie.id_pytania, tekst: wlasnaOdpowiedz.trim() },
                        wlasnaOdpowiedz.trim(),
                      );
                      setWlasnaOdpowiedz("");
                    }
                  }}
                  placeholder="Albo napisz własną odpowiedź"
                  className="flex-1 min-w-[min(16rem,100%)] rounded-[var(--radius-button)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-sm"
                />
                <button
                  onClick={() => {
                    if (!wlasnaOdpowiedz.trim()) return;
                    void odpowiedz(
                      { id_pytania: pytanie.id_pytania, tekst: wlasnaOdpowiedz.trim() },
                      wlasnaOdpowiedz.trim(),
                    );
                    setWlasnaOdpowiedz("");
                  }}
                  disabled={!wlasnaOdpowiedz.trim()}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  <Send size={14} aria-hidden="true" /> Wyślij
                </button>
              </div>

              {/* „Szukaj mimo to" — obecny ZAWSZE. Pominięcie nie jest karą:
                  uruchamia wyszukiwanie wariantowe, oznaczone w odpowiedzi. */}
              <button
                onClick={() =>
                  void odpowiedz(
                    { id_pytania: pytanie.id_pytania, pominieto: true },
                    "Szukaj mimo to — bez zawężenia",
                  )
                }
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-link)] underline underline-offset-2"
              >
                <SkipForward size={14} aria-hidden="true" /> Szukaj mimo to — bez odpowiadania
              </button>
            </div>
          )}

          {/* ── Omówienie ────────────────────────────────────────────── */}
          {analiza && (
            <div className="px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
                Omówienie
              </p>

              {analiza.walidacja.u2 === "nieudana" ? (
                <div className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error)]/[0.05] px-4 py-3">
                  <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[var(--color-error)]" aria-hidden="true" />
                  <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">
                    Omówienie zostało odrzucone przez kontrolę źródeł
                    {analiza.walidacja.naruszenia?.length
                      ? ` (${analiza.walidacja.naruszenia.join(", ")})`
                      : ""}
                    . Wyniki poniżej pochodzą wprost z bazy i są nienaruszone.
                  </p>
                </div>
              ) : (
                <ol className="space-y-2.5">
                  {KOLEJNOSC_SEKCJI.map(([klucz, etykieta]) => {
                    const s = analiza.sekcje[klucz] as Sekcja & { obecna?: boolean };
                    if (!s?.zdanie || s.zdanie === "brak" || s.obecna === false) return null;
                    return (
                      <li key={klucz} className="text-sm leading-relaxed text-[var(--color-text-primary)]">
                        <span className="font-semibold text-[var(--color-text-secondary)]">{etykieta}. </span>
                        {s.zdanie}
                        {s.przypisy?.map((p) => (
                          <a
                            key={p.nr}
                            href={`#trafienie-${p.trafienie}`}
                            className="ml-1 align-super text-xs font-semibold text-[var(--color-text-link)] no-underline"
                            aria-label={`Przypis ${p.nr} — przejdź do trafienia`}
                          >
                            [{p.nr}]
                          </a>
                        ))}
                      </li>
                    );
                  })}
                </ol>
              )}

              {analiza.wariantowe && (
                <p className="text-sm text-[var(--color-text-secondary)] mt-3 leading-relaxed">
                  Wyszukiwanie wariantowe — pytanie doprecyzowujące zostało pominięte, więc zbiór
                  nie został zawężony.
                </p>
              )}
              {analiza.budzet_niepelny && (
                <p className="text-sm text-[var(--color-text-secondary)] mt-1.5 leading-relaxed">
                  Do omówienia nie weszła całość materiału — budżet sesji objął tylko część dokumentów.
                </p>
              )}

              {/* Sugerowane pytania dalsze (§ 5.4 pkt 6). Klikniecie zadaje
                  pytanie od nowa — rozmowa nie konczy sie slepym zaulkiem. */}
              {(analiza.pytania_dalsze?.length ?? 0) > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
                    Pytania dalsze
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {(analiza.pytania_dalsze ?? []).map((p) => (
                      <li key={p}>
                        <button
                          type="button"
                          disabled={pracuje}
                          onClick={() => zacznij(p)}
                          className="rounded-full border border-[var(--color-border-default)] px-3.5 py-1.5 text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)] hover:text-[var(--color-text-primary)] transition-colors disabled:opacity-50"
                        >
                          {p}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Różnica (c): zastrzeżenie tym samym stopniem pisma co omówienie. */}
              <Zastrzezenie tresc={analiza.zastrzezenie} />
            </div>
          )}

          {zakonczenie && (
            <div className="px-5 py-3 flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
              {zakonczenie}
            </div>
          )}

          {blad && (
            <div className="px-5 py-3 text-sm text-[var(--color-error)]">{blad}</div>
          )}
          <div ref={koniec} />
        </div>
      )}

      {/* ── Pole kontynuacji ─────────────────────────────────────────── */}
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!wPolu) return;
          if (rozmowaTrwa && idSesji.current) {
            void odpowiedz({ doprecyzowanie: wPolu }, wPolu);
          } else {
            void zacznij(wPolu);
          }
          setFraza("");
        }}
      >
        <label htmlFor="pole-rozmowy" className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">
          {rozmowaTrwa ? "Dopytaj albo zawęź — rozmowa jest kontynuowana" : "Opisz, czego szukasz"}
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <MessageSquare
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              id="pole-rozmowy"
              value={fraza}
              onChange={(e) => setFraza(e.target.value)}
              disabled={pracuje}
              placeholder={
                rozmowaTrwa
                  ? "np. a co z terminem, gdy dzieło nie zostało oddane?"
                  : "np. przedawnienie roszczenia o zapłatę wynagrodzenia z umowy o dzieło"
              }
              className="w-full rounded-[var(--radius-button)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] py-2.5 pl-10 pr-3.5 text-sm disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={!wPolu || pracuje}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {pracuje ? <Loader2 size={15} className="animate-spin" /> : <CornerDownLeft size={15} aria-hidden="true" />}
            {rozmowaTrwa ? "Dopytaj" : "Szukaj"}
          </button>
        </div>
      </form>

      {!rozmowaTrwa && <Zastrzezenie />}
    </section>
  );
}
