// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Rozmowa from "./Rozmowa";
import LiniaOrzeczniczaSekcja, { Powolania } from "./LiniaOrzecznicza";
import Zastrzezenie from "./Zastrzezenie";
import LimitAi from "@/components/konto/LimitAi";
import {
  Search, Loader2, BookOpen, Scale, MessageSquareQuote,
  GitBranch, ArrowRight, Wand2, ChevronRight, ChevronUp, ChevronDown,
} from "lucide-react";
import type {
  WynikSzukania, TrafieniePrzepis, TrafienieOrzeczenie,
  TrafienieKomentarz, TrafienieLinia, WarstwaWyszukiwania,
} from "@/lib/przepisy";
import { adresStrefy } from "@/lib/strefa-klienta";
import { segmentJednostki } from "@/data/przepisy";

type Zakladka = "wszystko" | "przepisy" | "orzecznictwo" | "komentarze" | "linie";

// Baza oddaje w trafieniu wiecej pol, niz deklaruja typy w `lib/przepisy.ts`
// (proxy przepuszcza cale cialo odpowiedzi). Czytamy je tutaj, zamiast
// dopisywac do cudzego pliku.
type MetrykaPrzepisu = {
  status?: string | null;
  wejscie_w_zycie?: string | null;
  publikator?: string | null;
  wersja_od?: string | null;
};

type PrzepisNaKarcie = TrafieniePrzepis & {
  /** Postać kanoniczna z indeksem górnym („21^1”); `numer` bywa sklejony („211”). */
  numer_kanon?: string | null;
  akt?: string | null;
  cytat?: string | null;
  publikator?: string | null;
  metryka?: MetrykaPrzepisu | null;
};

type OrzeczenieNaKarcie = TrafienieOrzeczenie & { rodzaj?: string | null };

type KomentarzNaKarcie = TrafienieKomentarz & {
  akt?: string | null;
  cytat?: string | null;
  publikator?: string | null;
};

const ZAKLADKI: Array<{ id: Zakladka; etykieta: string; Ikona: typeof BookOpen }> = [
  { id: "wszystko", etykieta: "Wszystko", Ikona: Search },
  { id: "przepisy", etykieta: "Przepisy", Ikona: BookOpen },
  { id: "orzecznictwo", etykieta: "Orzecznictwo", Ikona: Scale },
  { id: "komentarze", etykieta: "Komentarze", Ikona: MessageSquareQuote },
  { id: "linie", etykieta: "Linie orzecznicze", Ikona: GitBranch },
];

const PRZYKLADY = [
  "przedawnienie roszczenia z umowy pożyczki",
  "sprzeciw od nakazu zapłaty termin",
  "rozwód bez orzekania o winie przesłanki",
  "klauzule abuzywne w umowie kredytu",
  "wypowiedzenie umowy o pracę bez przyczyny",
  "zachowek po darowiźnie",
];

// Mapa slugow pochodzi z `pelny-produkt/e2-slugi.json` — wykaz aktow, ktore
// wystawia wykonawca E2. KPK, KW, KSH, ORD i UKSC zaczna odpowiadac dopiero po
// jego wdrozeniu; do tego czasu odsylacz do nich prowadzi na strone, ktorej
// jeszcze nie ma. Zaleznosc odnotowana w wyniku etapu.
const SLUGI_AKTOW: Record<string, string> = {
  KC: "kodeks-cywilny",
  KPC: "kodeks-postepowania-cywilnego",
  KK: "kodeks-karny",
  KPK: "kodeks-postepowania-karnego",
  KW: "kodeks-wykroczen",
  KP: "kodeks-pracy",
  KRO: "kodeks-rodzinny-i-opiekunczy",
  KPA: "kodeks-postepowania-administracyjnego",
  KSH: "kodeks-spolek-handlowych",
  ORD: "ordynacja-podatkowa",
  UKSC: "ustawa-o-kosztach-sadowych-w-sprawach-cywilnych",
};

// Skroty aktow rozwiniete do pelnych nazw. Sam skrot nic nie mowi osobie, ktora
// nie zna prawa — a to ona jest klientem tej wyszukiwarki.
const NAZWY_AKTOW: Record<string, string> = {
  KC: "Kodeks cywilny",
  KPC: "Kodeks postępowania cywilnego",
  KK: "Kodeks karny",
  KPK: "Kodeks postępowania karnego",
  KW: "Kodeks wykroczeń",
  KP: "Kodeks pracy",
  KRO: "Kodeks rodzinny i opiekuńczy",
  KPA: "Kodeks postępowania administracyjnego",
  KSH: "Kodeks spółek handlowych",
  ORD: "Ordynacja podatkowa",
  UKSC: "Ustawa o kosztach sądowych w sprawach cywilnych",
};

/**
 * Baza zwraca tez akty jako dlugie slugi, sygnatury Dz.U. albo klucze wewnetrzne
 * z podkresleniem (`KC_PRZYP`). Klucz wewnetrzny nie jest tekstem dla czytelnika,
 * wiec czytamy jego czlon bazowy; gdy i to nie pomaga, oddajemy pusty napis.
 */
function czytelnyAkt(akt: string): string {
  if (!akt) return "";
  const kod = akt.toUpperCase();
  const pelna = NAZWY_AKTOW[kod] || NAZWY_AKTOW[kod.split("_")[0]];
  if (pelna) return pelna;
  if (/^DU\//.test(akt)) return akt.replace("DU/", "Dz.U. ");
  if (/_/.test(akt)) return "";
  if (akt.length <= 12) return akt;
  return akt
    .toLowerCase()
    .split("-")
    .map((s, i) => (i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s))
    .join(" ");
}

function odsylaczDoArtykulu(akt: string, numer: string, numerKanon?: string | null): string | null {
  const slug = SLUGI_AKTOW[(akt || "").toUpperCase()];
  if (!slug || !numer) return null;
  return `/przepisy/${slug}/${segmentJednostki(numer, numerKanon)}`;
}

// ─── Data po polsku ────────────────────────────────────────────────────
// Baza trzyma date w zapisie ISO. Prawnik cytuje „z 10 pazdziernika 2013 r.",
// nie „2013-10-10" — a obok, w tej samej karcie, liczby sa juz formatowane.

const MIESIACE = [
  "stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca",
  "lipca", "sierpnia", "września", "października", "listopada", "grudnia",
];

function dataPoPolsku(wartosc: string | null | undefined): string {
  const t = (wartosc || "").trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (!m) return t;
  const miesiac = Number(m[2]);
  if (miesiac < 1 || miesiac > 12) return t;
  return `${Number(m[3])} ${MIESIACE[miesiac - 1]} ${m[1]}`;
}

// ─── Podswietlanie frazy ───────────────────────────────────────────────
// Tekst dzielimy na czesci tak, ze ich zlaczenie jest znak w znak rowne
// wejsciu. To warunek odbioru: strona ma pokazac tyle znakow, ile jest w bazie.

type Czesc = { t: string; wyroznione: boolean };

function slowaZapytania(fraza: string): string[] {
  return fraza.toLowerCase().split(/\s+/).filter((s) => s.length > 3);
}

function podzielNaCzesci(tekst: string, fraza: string): Czesc[] {
  const slowa = slowaZapytania(fraza);
  if (!slowa.length) return [{ t: tekst, wyroznione: false }];
  const czesci: Czesc[] = [];
  let bufor = "";
  for (const wyraz of tekst.split(/(\s+)/)) {
    const czysty = wyraz.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]/g, "");
    const trafiony =
      czysty.length > 0 &&
      slowa.some((s) => czysty.startsWith(s.slice(0, Math.max(4, s.length - 2))));
    if (trafiony) {
      if (bufor) { czesci.push({ t: bufor, wyroznione: false }); bufor = ""; }
      czesci.push({ t: wyraz, wyroznione: true });
    } else {
      bufor += wyraz;
    }
  }
  if (bufor) czesci.push({ t: bufor, wyroznione: false });
  return czesci;
}

function Podswietlenie({ czesci }: { czesci: Czesc[] }) {
  let nr = 0;
  return (
    <>
      {czesci.map((c, i) =>
        c.wyroznione ? (
          <mark
            key={i}
            data-trafienie={nr++}
            className="bg-[var(--color-brand-gold)]/20 text-inherit rounded px-0.5 scroll-mt-24"
          >
            {c.t}
          </mark>
        ) : (
          <span key={i}>{c.t}</span>
        ),
      )}
    </>
  );
}

function odmiana(n: number, jeden: string, kilka: string, wiele: string): string {
  if (n === 1) return jeden;
  const d = n % 10;
  const s = n % 100;
  if (d >= 2 && d <= 4 && !(s >= 12 && s <= 14)) return kilka;
  return wiele;
}

/** Strona obliczeniowa to 1800 znakow — miara, ktora prawnik zna z praktyki. */
function stronyTekstu(znakow: number): number {
  return Math.max(1, Math.round(znakow / 1800));
}

/**
 * Nawigacja po trafieniach frazy. Bez niej podswietlenie w dlugim uzasadnieniu
 * jest niewidoczne — uzytkownik nie przewinie 40 tysiecy znakow, zeby sprawdzic,
 * czy jego slowa tam sa.
 */
function NawigacjaTrafien(
  { liczba, kontener }: { liczba: number; kontener: React.RefObject<HTMLDivElement | null> },
) {
  const [biezace, setBiezace] = useState(0);

  function skocz(krok: number) {
    const marki = kontener.current?.querySelectorAll<HTMLElement>("mark[data-trafienie]");
    if (!marki || marki.length === 0) return;
    const nowe = ((biezace + krok) % marki.length + marki.length) % marki.length;
    setBiezace(nowe);
    marki.forEach((m) => { m.style.outline = ""; });
    const cel = marki[nowe];
    cel.style.outline = "2px solid var(--color-brand-primary)";
    cel.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  return (
    <p className="text-xs text-[var(--color-text-muted)] mb-2 inline-flex items-center gap-2 flex-wrap">
      <span>
        {liczba.toLocaleString("pl-PL")} {odmiana(liczba, "wystąpienie", "wystąpienia", "wystąpień")} Twoich słów
      </span>
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={() => skocz(-1)}
          aria-label="Poprzednie wystąpienie frazy"
          className="p-1 rounded border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] transition-colors"
        >
          <ChevronUp size={12} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => skocz(1)}
          aria-label="Następne wystąpienie frazy"
          className="p-1 rounded border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] transition-colors"
        >
          <ChevronDown size={12} aria-hidden="true" />
        </button>
        <span aria-live="polite">{Math.min(biezace + 1, liczba)} z {liczba}</span>
      </span>
    </p>
  );
}

// Kody sadow i dziedzin z bazy nie sa tekstem dla czytelnika. Albo pelna nazwa
// po polsku, albo nic — surowy kod nie ma prawa trafic na ekran.
const NAZWY_SADOW: Record<string, string> = {
  SN: "Sąd Najwyższy",
  NSA: "Naczelny Sąd Administracyjny",
  WSA: "Wojewódzki Sąd Administracyjny",
  SA: "Sąd Apelacyjny",
  SO: "Sąd Okręgowy",
  SR: "Sąd Rejonowy",
  TK: "Trybunał Konstytucyjny",
  TSUE: "Trybunał Sprawiedliwości Unii Europejskiej",
  KIO: "Krajowa Izba Odwoławcza",
  powszechny: "Sąd powszechny",
  interpretacja: "Interpretacja podatkowa",
  inny: "",
};

// Sady, ktorych w Polsce jest jeden — nazwa rodzajowa wystarcza do zacytowania.
const SADY_JEDYNE = new Set(["SN", "NSA", "TK", "TSUE", "KIO"]);

// Nazwy rodzajowe bez miasta. Sadow rejonowych jest ponad 300; „Sad Rejonowy"
// bez miejscowosci nie pozwala zacytowac orzeczenia, wiec mowimy o tym wprost,
// zamiast udawac, ze sad jest ustalony.
const NAZWY_RODZAJOWE = new Set([
  "Sąd Rejonowy", "Sąd Okręgowy", "Sąd Apelacyjny",
  "Wojewódzki Sąd Administracyjny", "Sąd powszechny",
]);

function opisSadu(
  sad: string | null | undefined,
  sadTyp: string | null | undefined,
): { tekst: string; ustalony: boolean } {
  const wlasciwy = (sad || "").trim();
  if (wlasciwy && !NAZWY_RODZAJOWE.has(wlasciwy)) return { tekst: wlasciwy, ustalony: true };
  const kod = (sadTyp || "").trim();
  if (SADY_JEDYNE.has(kod)) return { tekst: NAZWY_SADOW[kod], ustalony: true };
  const rodzajowa = wlasciwy || NAZWY_SADOW[kod] || "";
  if (rodzajowa) return { tekst: `${rodzajowa} — nie ustalono, który`, ustalony: false };
  return { tekst: "sądu nie ustalono w bazie", ustalony: false };
}

// Waga karty. Uchwala Sadu Najwyzszego i postanowienie sadu rejonowego nie moga
// wygladac tak samo — hierarchia zrodel jest tresciowa, nie ozdobna.
const WAGA_SADU: Record<string, number> = {
  TK: 3, TSUE: 3, SN: 3, NSA: 3,
  SA: 2, WSA: 2,
  SO: 1, KIO: 1,
  SR: 0, powszechny: 0, interpretacja: 0, inny: 0,
};

function wagaSadu(sadTyp: string | null | undefined): number {
  return WAGA_SADU[(sadTyp || "").trim()] ?? 0;
}

const NAZWY_DZIEDZIN: Record<string, string> = {
  cywilne: "sprawa cywilna",
  gospodarcze: "sprawa gospodarcza",
  karne: "sprawa karna",
  administracyjne: "sprawa administracyjna",
  podatkowe: "sprawa podatkowa",
  pracy: "sprawa z zakresu prawa pracy",
  ubezpieczen: "sprawa z zakresu ubezpieczeń społecznych",
  "ubezpieczeń": "sprawa z zakresu ubezpieczeń społecznych",
  "kontrola-nadzwyczajna": "kontrola nadzwyczajna",
  dyscyplinarne: "sprawa dyscyplinarna",
  "zagadnienia-prawne": "zagadnienie prawne",
};

function nazwaDziedziny(kod: string | null | undefined): string {
  return NAZWY_DZIEDZIN[(kod || "").trim().toLowerCase()] || "";
}

/** Rodzaj orzeczenia z bazy — pierwsza litera wielka, reszta bez zmian. */
function rodzajOrzeczenia(rodzaj: string | null | undefined): string {
  const t = (rodzaj || "").trim();
  if (!t) return "";
  return t.charAt(0).toLocaleUpperCase("pl-PL") + t.slice(1);
}

// Prog zwijania osobny dla kazdego rodzaju tresci: teza ma byc czytana od razu,
// pelne brzmienie jednostki bywa dluzsze, komentarz jest z natury opracowaniem.
const PROG_TEZA = 1200;
const PROG_PRZEPIS = 2200;
const PROG_KOMENTARZ = 3000;
const PROG_LINIA = 2200;

const OPIS_WARSTWY: Record<string, string> = {
  fts: "trafienie po słowach zapytania",
  wektor: "trafienie po znaczeniu",
  lsa: "trafienie po podobieństwie tematu",
  autotezy: "trafienie w tezie zbudowanej z orzecznictwa",
};

/** Dlaczego ten rekord w ogole sie pokazal. Przy wyszukiwaniu znaczeniowym
 *  uzytkownik czesto nie widzi w wyniku zadnego ze swoich slow. */
function Warstwy({ warstwy }: { warstwy?: WarstwaWyszukiwania[] }) {
  const opisy = (warstwy || [])
    .map((w) => OPIS_WARSTWY[String(w)])
    .filter((x): x is string => Boolean(x));
  if (!opisy.length) return null;
  return (
    <p className="text-xs text-[var(--color-text-muted)] mt-3">
      Dlaczego ten wynik: {opisy.join(" · ")}
    </p>
  );
}

function znaczeniowe(warstwy?: WarstwaWyszukiwania[]): boolean {
  return (warstwy || []).some((w) => w === "wektor" || w === "lsa" || w === "autotezy");
}

/**
 * Tresc trafienia. Zasada obowiazujaca od 05.09.2026: tekstu, ktory uzytkownik
 * czyta, NIE WOLNO uciac — ani obcieciem, ani wielokropkiem, ani wizualnym zaciskiem
 * `line-clamp`. Dlugosc obslugujemy sekcja zwijana, nie obcinaniem. Podswietlanie
 * dziala na kazdej dlugosci: to wlasnie po nie uzytkownik otwiera pelna tresc.
 */
function Tresc({ tekst, fraza, etykieta, prog, warstwy, wstep }: {
  tekst: string;
  fraza: string;
  etykieta: string;
  prog: number;
  warstwy?: WarstwaWyszukiwania[];
  wstep?: string;
}) {
  const kontener = useRef<HTMLDivElement>(null);
  const czesci = useMemo(() => podzielNaCzesci(tekst, fraza), [tekst, fraza]);
  const trafien = useMemo(
    () => czesci.reduce((s, c) => s + (c.wyroznione ? 1 : 0), 0),
    [czesci],
  );
  const szukanoSlow = slowaZapytania(fraza).length > 0;
  const dlugi = tekst.length > prog;
  const stron = stronyTekstu(tekst.length);

  const cialo = (
    <div ref={kontener}>
      {wstep && (
        <p className="text-xs text-[var(--color-text-muted)] italic mb-2">{wstep}</p>
      )}
      {szukanoSlow && trafien > 0 && (
        <NawigacjaTrafien liczba={trafien} kontener={kontener} />
      )}
      {szukanoSlow && trafien === 0 && (
        <p className="text-xs text-[var(--color-text-muted)] mb-2">
          {znaczeniowe(warstwy)
            ? "Żadne z Twoich słów nie występuje w tym tekście — ten wynik znalazła warstwa znaczeniowa, dopasowując sens zapytania."
            : "Żadne z Twoich słów nie występuje w tym tekście."}
        </p>
      )}
      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed whitespace-pre-line">
        <Podswietlenie czesci={czesci} />
      </p>
    </div>
  );

  if (!dlugi) return cialo;
  return (
    <details className="group">
      <summary className="cursor-pointer list-none inline-flex items-center gap-1 text-sm font-medium text-[var(--color-brand-primary)] hover:underline">
        <ChevronRight size={14} className="transition-transform group-open:rotate-90" aria-hidden="true" />
        {etykieta} — ok. {stron} {odmiana(stron, "strona", "strony", "stron")}
        {szukanoSlow && trafien > 0
          ? `, ${trafien} ${odmiana(trafien, "wystąpienie", "wystąpienia", "wystąpień")} Twoich słów`
          : ""}
      </summary>
      <div className="mt-2">{cialo}</div>
    </details>
  );
}

/** Jedyny dopuszczalny przypadek niepelnej tresci: gdy bazy po prostu jej nie ma. */
function BrakTresci({ co }: { co: string }) {
  return (
    <p className="text-sm text-[var(--color-text-muted)] italic">
      {co}
    </p>
  );
}

/** Pelne uzasadnienie orzeczenia — doczytywane na zadanie, w calosci. */
function PelneOrzeczenie({ id, sygnatura, znakow, fraza, warstwy }: {
  id?: number;
  sygnatura: string;
  znakow?: number;
  fraza: string;
  warstwy?: WarstwaWyszukiwania[];
}) {
  const [tekst, setTekst] = useState<string>("");
  const [ladowanie, setLadowanie] = useState(false);
  const [blad, setBlad] = useState("");

  const pobierz = useCallback(async () => {
    if (tekst || ladowanie) return;
    setLadowanie(true);
    setBlad("");
    try {
      const res = await fetch("/api/przepisy/orzeczenie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { sygnatura }),
      });
      const d = (await res.json().catch(() => ({}))) as
        { ok?: boolean; orzeczenie?: { tekst?: string }; error?: string };
      if (!d.ok || !d.orzeczenie?.tekst) setBlad(d.error || "Nie udało się pobrać treści.");
      else setTekst(d.orzeczenie.tekst);
    } catch {
      setBlad("Brak połączenia z bazą.");
    } finally {
      setLadowanie(false);
    }
  }, [id, sygnatura, tekst, ladowanie]);

  const stron = typeof znakow === "number" && znakow > 0 ? stronyTekstu(znakow) : 0;

  return (
    <details className="group mt-3" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) void pobierz(); }}>
      <summary className="cursor-pointer list-none inline-flex items-center gap-1 text-sm font-medium text-[var(--color-brand-primary)] hover:underline">
        <ChevronRight size={14} className="transition-transform group-open:rotate-90" aria-hidden="true" />
        Pełna treść orzeczenia{stron > 0 ? ` — ok. ${stron} ${odmiana(stron, "strona", "strony", "stron")}` : ""}
      </summary>
      <div className="mt-2">
        {ladowanie && (
          <p className="text-sm text-[var(--color-text-muted)] inline-flex items-center gap-2">
            <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Pobieram całość
          </p>
        )}
        {blad && <p role="alert" className="text-sm text-[var(--color-feedback-error,#b00)]">{blad}</p>}
        {tekst && (
          <Tresc
            tekst={tekst}
            fraza={fraza}
            etykieta="Pełna treść orzeczenia"
            prog={Number.MAX_SAFE_INTEGER}
            warstwy={warstwy}
          />
        )}
      </div>
    </details>
  );
}

/** Pusty zakres wyników. Zakres, na który baza nie zdążyła odpowiedzieć, to nie „brak trafień”. */
function PustyZakres({ brakOdpowiedzi }: { brakOdpowiedzi: boolean }) {
  return (
    <p
      role={brakOdpowiedzi ? "alert" : undefined}
      className="text-sm text-[var(--color-text-secondary)] rounded-[var(--radius-card)] border border-dashed border-[var(--color-border-subtle)] px-4 py-3"
    >
      {brakOdpowiedzi
        ? "Baza nie odpowiedziała dla tego zakresu w wyznaczonym czasie — to nie jest brak trafień. Wyślij zapytanie ponownie."
        : "Brak trafień w tym repozytorium dla tego zapytania."}
    </p>
  );
}

function Karta({ children, waga = 0 }: { children: React.ReactNode; waga?: number }) {
  const akcent =
    waga >= 3
      ? "border-l-4 border-l-[var(--color-brand-primary)]"
      : waga === 2
        ? "border-l-2 border-l-[var(--color-brand-primary)]/50"
        : "";
  return (
    <div className={`rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] ${akcent} bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-brand-primary)]/35 transition-colors`}>
      {children}
    </div>
  );
}

function Odznaka({ tekst, mocna }: { tekst: string; mocna?: boolean }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-5 ${
        mocna
          ? "bg-[var(--color-brand-primary)] text-white"
          : "border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]"
      }`}
    >
      {tekst}
    </span>
  );
}

export default function Wyszukiwarka({ zapytaniePoczatkowe }: { zapytaniePoczatkowe: string }) {
  const [wysylane, setWysylane] = useState(zapytaniePoczatkowe);
  const [fraza, setFraza] = useState(zapytaniePoczatkowe);
  const [wynik, setWynik] = useState<WynikSzukania | null>(null);
  const [ladowanie, setLadowanie] = useState(() => zapytaniePoczatkowe.trim().length >= 3);
  const [blad, setBlad] = useState("");
  const [zakladka, setZakladka] = useState<Zakladka>("wszystko");
  // Tryb „baza” to wyszukiwanie bez modelu (bez limitu); tryb „ai” otwiera rozmowę z asystentem,
  // która zużywa zapytanie AI z planu konta, zapytań jednorazowych albo kredytów (od 09.10.2026).
  const [tryb, setTryb] = useState<"baza" | "ai">("baza");
  // Ziarno rozmowy: zmiana wartości przemontowuje okno i otwiera nową sesję. Rozmowa rusza wyłącznie
  // z wyraźnej czynności użytkownika w trybie AI — fraza z adresu uruchamia wyszukiwanie bez modelu.
  const [zarodek, setZarodek] = useState<string>("");
  const [odswiezLimit, setOdswiezLimit] = useState(0);
  // Kolejność repozytoriów ustala model (§ 4), a nie stała w kodzie.
  const [kolejnoscRepo, setKolejnoscRepo] = useState<string[] | null>(null);
  const poleRef = useRef<HTMLInputElement>(null);
  const biegRef = useRef(0);
  const [asystent, setAsystent] = useState<string>("");
  const [asystentLad, setAsystentLad] = useState(false);
  const [asystentBlad, setAsystentBlad] = useState("");
  const [asystentLimit, setAsystentLimit] = useState(false);

  // Nowa fraza z adresu (nawigacja serwerowa) — stan ustawiany w renderze, nie w efekcie.
  const [poczatkowe, setPoczatkowe] = useState(zapytaniePoczatkowe);
  if (poczatkowe !== zapytaniePoczatkowe) {
    setPoczatkowe(zapytaniePoczatkowe);
    if (zapytaniePoczatkowe.trim().length >= 3) {
      setLadowanie(true); setBlad(""); setAsystent(""); setAsystentBlad("");
    }
  }

  // Omówienie należy do biegu, w którym je zamówiono: odpowiedź dla poprzedniej frazy, która przyjdzie
  // po nowym wyszukiwaniu, nie może zastąpić omówienia bieżących wyników.
  const zapytajAsystenta = useCallback(async (zrodlo: WynikSzukania | null, bieg: number = biegRef.current) => {
    const wynik = zrodlo;
    if (!wynik) return;
    setAsystentLad(true);
    setAsystentBlad("");
    setAsystentLimit(false);
    // Do asystenta idzie tylko to, co baza juz zwrocila — po kilka trafien
    // z kazdej kategorii, z etykieta i migawka. Model orientuje w wynikach,
    // nie siega poza nie.
    const trafienia = [
      ...wynik.przepisy.slice(0, 4).map((p) => ({ typ: "przepis", etykieta: `Art. ${p.numer} ${p.akt_skrot}`, migawka: (p.tresc_pelna || p.migawka).slice(0, 1200) })),
      ...wynik.orzecznictwo.slice(0, 4).map((o) => ({ typ: "orzeczenie", etykieta: o.sygnatura, migawka: (o.teza_pelna || o.teza || o.migawka).slice(0, 1200) })),
      ...wynik.komentarze.slice(0, 2).map((k) => ({ typ: "komentarz", etykieta: `${k.kodeks ?? ""} ${k.numer_artykulu ? "art. " + k.numer_artykulu : ""}`.trim(), migawka: (k.tresc_pelna || k.migawka).slice(0, 1200) })),
    ];
    try {
      const res = await fetch("/api/przepisy/asystent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zapytanie: wynik.fraza, trafienia }),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; odpowiedz?: string; error?: string };
      if (bieg !== biegRef.current) return;
      if (!d.ok || !d.odpowiedz) {
        setAsystentBlad(d.error || "Asystent nie odpowiedział.");
        setAsystentLimit(res.status === 402);
      } else setAsystent(d.odpowiedz);
    } catch {
      if (bieg === biegRef.current) setAsystentBlad("Brak połączenia z asystentem.");
    } finally {
      if (bieg === biegRef.current) setAsystentLad(false);
      setOdswiezLimit((n) => n + 1);
    }
  }, []);

  // Część asynchroniczna wyszukiwania — stan zmienia dopiero po odpowiedzi.
  const pobierzWyniki = useCallback(async (czyste: string, bieg: number, zakladkaPo: Zakladka) => {
    try {
      const res = await fetch("/api/przepisy/szukaj", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zapytanie: czyste, limit: 12 }),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; wynik?: WynikSzukania; error?: string };
      if (bieg !== biegRef.current) return; // starsze żądanie — porzucamy
      if (!d.ok || !d.wynik) {
        setBlad(d.error || "Nie udało się wyszukać.");
        setWynik(null);
      } else {
        setWynik(d.wynik);
        setZakladka(zakladkaPo);
        // Omówienie AI nie startuje samo: zużywa zapytanie z limitu konta, więc uruchamia je
        // przycisk nad wynikami. Samo wyszukiwanie w bazie jest bez limitu.
      }
    } catch {
      if (bieg === biegRef.current) {
        setBlad("Brak połączenia z serwerem.");
        setWynik(null);
      }
    } finally {
      if (bieg === biegRef.current) setLadowanie(false);
    }
  }, []);

  // Zapytanie żyje w adresie — wynik da się wysłać komuś odsyłaczem,
  // a przyciski wstecz i dalej działają jak wszędzie indziej.
  // Stan „ładuję” dla frazy z adresu ustawia render, efekt tylko pobiera.
  useEffect(() => {
    const q = zapytaniePoczatkowe.trim();
    if (q.length >= 3) void pobierzWyniki(q, ++biegRef.current, "wszystko");
    else poleRef.current?.focus();
  }, [zapytaniePoczatkowe, pobierzWyniki]);

  const zapiszAdres = useCallback((q: string) => {
    // Ścieżka bieżącej strony: wyszukiwarka działa też w panelu konta (/panel/baza-lex).
    const sciezka = window.location.pathname;
    const adres = q ? `${sciezka}?q=${encodeURIComponent(q)}` : sciezka;
    if (window.location.pathname + window.location.search === adres) return;
    window.history.pushState({ q }, "", adres);
  }, []);

  // Nowa fraza unieważnia bieżący bieg: spóźniona odpowiedź wyszukiwania albo omówienie poprzedniej
  // frazy nie trafi już na ekran. Tryb „baza” szuka bez modelu; rozmowę AI otwiera tylko tryb „ai”.
  const nowaFraza = useCallback((q: string, zapisz = true, zakladkaPo: Zakladka = "wszystko") => {
    const bieg = ++biegRef.current;
    setAsystent(""); setAsystentBlad(""); setAsystentLad(false);
    setWysylane(q);
    setFraza(q);
    if (zapisz) zapiszAdres(q);
    if (tryb === "ai") {
      setLadowanie(false);
      setZarodek(q);
      return;
    }
    const czyste = q.trim();
    if (czyste.length < 3) {
      setLadowanie(false);
      return;
    }
    setLadowanie(true);
    setBlad("");
    void pobierzWyniki(czyste, bieg, zakladkaPo);
  }, [zapiszAdres, tryb, pobierzWyniki]);

  function wyslij(e: React.FormEvent) {
    e.preventDefault();
    if (fraza.trim().length < 3) {
      setBlad("Wpisz co najmniej trzy znaki.");
      setWynik(null);
      return;
    }
    nowaFraza(fraza);
  }

  // Kazde nowe zapytanie zaklada wpis w historii (`pushState`), wiec „wstecz"
  // wraca do poprzedniego zapytania zamiast wyrzucac z wyszukiwarki. Tu odbieramy
  // ten powrot i odtwarzamy wynik dla adresu, na ktory przegladarka wrocila.
  useEffect(() => {
    function powrot() {
      const q = new URLSearchParams(window.location.search).get("q") || "";
      nowaFraza(q, false);
      if (q.trim().length < 3) { setWynik(null); setBlad(""); }
    }
    window.addEventListener("popstate", powrot);
    return () => window.removeEventListener("popstate", powrot);
  }, [nowaFraza]);

  /** Orzeczenia do wskazanego przepisu — nowe zapytanie po wzorze cytowania. */
  const szukajOrzeczenDoPrzepisu = useCallback((p: PrzepisNaKarcie) => {
    const q = (p.cytat || p.oznaczenie || `art. ${p.numer} ${p.akt_skrot}`).trim();
    setZakladka("orzecznictwo");
    nowaFraza(q, true, "orzecznictwo");
  }, [nowaFraza]);

  const liczby = useMemo(() => ({
    przepisy: wynik?.przepisy.length ?? 0,
    orzecznictwo: wynik?.orzecznictwo.length ?? 0,
    komentarze: wynik?.komentarze.length ?? 0,
    linie: wynik?.linie.length ?? 0,
  }), [wynik]);

  const razem = liczby.przepisy + liczby.orzecznictwo + liczby.komentarze + liczby.linie;
  const bezOdpowiedzi = (co: Zakladka) => Boolean((wynik?.zakresy_bez_odpowiedzi as string[] | undefined)?.includes(co));
  const pokaz = (co: Zakladka) => zakladka === "wszystko" || zakladka === co;
  // Kolejność repozytoriów ustala model (§ 4 specyfikacji), a nie stała w kodzie.
  // Dopóki `lex.analiza` nie poda kolejności, obowiązuje porządek źródeł prawa.
  const pozycjaRepo = (co: string) => {
    const i = kolejnoscRepo?.indexOf(co) ?? -1;
    return i >= 0 ? i : ["przepisy", "orzecznictwo", "komentarze", "linie"].indexOf(co);
  };

  return (
    <div>
      {/* Okno rozmowy — zastępuje pojedyncze pole tekstowe.
          Model wchodzi PRZED wyszukiwaniem (§ 2.1 specyfikacji): rozbiera frazę,
          w razie potrzeby dopytuje, prowadzi rundy i dopiero potem oddaje omówienie.
          Karty wyników poniżej są bez zmian — okno rozmowy podaje im ten sam
          kształt `WynikSzukania`, którego oczekują, więc etap E1 zostaje nietknięty. */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Tryb wyszukiwarki" className="inline-flex rounded-full border border-[var(--color-border-subtle)] p-1">
          {([["baza", "Wyszukiwanie w bazie"], ["ai", "Asystent"]] as const).map(([id, etykieta]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tryb === id}
              onClick={() => setTryb(id)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${tryb === id ? "bg-[var(--color-brand-primary)] text-white" : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"}`}
            >
              {etykieta}
            </button>
          ))}
        </div>
        <LimitAi odswiez={odswiezLimit} />
      </div>

      {tryb === "ai" ? (
        <>
          <p className="text-sm text-[var(--color-text-muted)] mb-3">
            Rozmowa z asystentem zużywa jedno zapytanie do asystenta (z limitu planu, zapytań jednorazowych albo kredytów).
            Odpowiedź na pytanie doprecyzowujące asystenta jest częścią tego samego zapytania.
          </p>
          <Rozmowa
            key={zarodek}
            zapytaniePoczatkowe={zarodek}
            onWyniki={(w) => { setWynik(w); setBlad(""); setOdswiezLimit((n) => n + 1); }}
            kolejnoscRepozytoriow={setKolejnoscRepo}
          />
        </>
      ) : (
        <form onSubmit={wyslij} role="search" className="mb-8 flex gap-2">
          <label htmlFor="fraza-bazy" className="sr-only">Szukaj w bazie Danaco LEX</label>
          <input
            id="fraza-bazy"
            ref={poleRef}
            value={fraza}
            onChange={(e) => setFraza(e.target.value)}
            placeholder="Np. zasiedzenie nieruchomości, art. 415 KC, II CSK 123/20"
            maxLength={300}
            className="flex-1 min-w-0 rounded-[var(--radius-button)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] px-5 py-3 text-sm font-semibold text-white"
          >
            <Search size={16} aria-hidden="true" /> Szukaj
          </button>
        </form>
      )}

      {/* Przykłady — tylko przed pierwszym wyszukaniem */}
      {!wynik && !ladowanie && !blad && (
        <div className="mb-10">
          <p className="text-sm text-[var(--color-text-muted)] mb-3">
            Nie musisz znać nazwy przepisu. Opisz sprawę zwykłym językiem — baza szuka też po znaczeniu.
          </p>
          <div className="flex flex-wrap gap-2">
            {PRZYKLADY.map((p) => (
              <button
                key={p}
                onClick={() => {
                  nowaFraza(p);
                }}
                className="px-3 py-1.5 rounded-full border border-[var(--color-border-subtle)] text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)] hover:text-[var(--color-brand-primary)] transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {blad && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-error)]/25 bg-[var(--color-error)]/5 p-4 text-sm text-[var(--color-error)] mb-6">
          {blad}
        </div>
      )}

      {ladowanie && (
        <div className="flex items-center gap-3 text-sm text-[var(--color-text-muted)] py-10 justify-center">
          <Loader2 size={18} className="animate-spin" />
          Przeszukuję bazę — przepisy, orzecznictwo, komentarze i linie orzecznicze…
        </div>
      )}

      {wynik && !ladowanie && razem > 0 && (
        <div className="mb-6 rounded-[var(--radius-card)] border border-[var(--color-brand-primary)]/25 bg-[var(--color-brand-50)] p-4">
          {asystentLad && (
            <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Czytam wyniki i przygotowuję omówienie…
            </p>
          )}
          {!asystent && !asystentLad && !asystentLimit && (
            <button
              onClick={() => void zapytajAsystenta(wynik)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)]/40 text-sm font-medium text-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary)]/[0.06] transition-colors"
            >
              <Wand2 size={15} aria-hidden="true" /> {asystentBlad ? "Spróbuj ponownie" : "Omów wyniki z asystentem (1 zapytanie)"}
            </button>
          )}
          {asystent && (
            <div className="flex items-start gap-2.5">
              <Wand2 size={16} className="text-[var(--color-brand-primary)] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">{asystent}</p>
                <Zastrzezenie />
              </div>
            </div>
          )}
          {asystentBlad && (
            <p role="alert" className="text-sm text-[var(--color-error)] mt-2">
              {asystentBlad}
              {asystentLimit && <> <Link href={adresStrefy("/panel/plan")} className="underline font-medium">Plany i kredyty</Link></>}
            </p>
          )}
        </div>
      )}

      {wynik && !ladowanie && (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-[var(--color-border-subtle)]">
            {ZAKLADKI.map(({ id, etykieta, Ikona }) => {
              const n = id === "wszystko" ? razem : liczby[id];
              const aktywna = zakladka === id;
              return (
                <button
                  key={id}
                  onClick={() => setZakladka(id)}
                  aria-pressed={aktywna}
                  disabled={n === 0}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                    aktywna
                      ? "bg-[var(--color-brand-primary)] text-white"
                      : "border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:border-[var(--color-brand-primary)]"
                  }`}
                >
                  <Ikona size={14} aria-hidden="true" />
                  {etykieta}
                  <span className={aktywna ? "opacity-80" : "text-[var(--color-text-muted)]"}>{n}</span>
                </button>
              );
            })}
          </div>

          {razem === 0 && (
            <div className="text-center py-16">
              {(wynik.zakresy_bez_odpowiedzi?.length ?? 0) > 0 ? (
                <>
                  <p className="text-lg font-semibold mb-2">Baza nie odpowiedziała w wyznaczonym czasie</p>
                  <p role="alert" className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
                    Brak wyników wynika z przerwy w odpowiedzi bazy, a nie z braku trafień dla „{wynik.fraza}”.
                    Wyślij zapytanie ponownie za chwilę.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-semibold mb-2">Brak trafień dla „{wynik.fraza}”</p>
                  <p className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
                    Spróbuj krótszego opisu albo innych słów. Baza szuka też po znaczeniu,
                    więc pomaga opisanie sytuacji zamiast pojedynczego terminu.
                  </p>
                </>
              )}
            </div>
          )}

          <div className="flex flex-col gap-10">
            {/* Linia orzecznicza (SPEC § 11.1/§ 11.2) — sekcja równorzędna wobec
                repozytoriów i postawiona przed nimi: to element kluczowy, nie
                dodatek pod listą i nie zakładka. Źródłem jest osobna trasa
                /linia_orzecznicza, a nie ten sam pakiet, z którego idą karty. */}
            <LiniaOrzeczniczaSekcja
              fraza={wynik.fraza}
              kolejnosc={-1}
              onOtworz={(sygnatura) => {
                setZakladka("orzecznictwo");
                nowaFraza(sygnatura);
              }}
            />
            {pokaz("przepisy") && (
              <section style={{ order: pozycjaRepo("przepisy") }}>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <BookOpen size={15} aria-hidden="true" /> Przepisy ({liczby.przepisy})
                </h2>
                {liczby.przepisy === 0 && <PustyZakres brakOdpowiedzi={bezOdpowiedzi("przepisy")} />}
                <div className="grid gap-3">
                  {(wynik.przepisy as PrzepisNaKarcie[]).map((p, i) => {
                    const href = odsylaczDoArtykulu(p.akt_skrot, p.numer, p.numer_kanon);
                    const nazwaAktu = (p.akt || "").trim() || czytelnyAkt(p.akt_skrot);
                    const naglowek = (
                      <>
                        <span className="font-semibold text-[var(--color-brand-primary)]">
                          {p.numer ? `Art. ${p.numer}` : ""} {nazwaAktu}
                        </span>
                        {p.tytul && <span className="text-[var(--color-text-primary)]"> — {p.tytul}</span>}
                      </>
                    );
                    const metryka = [
                      p.metryka?.status ? `stan prawny: ${p.metryka.status}` : "",
                      p.metryka?.wejscie_w_zycie
                        ? `w mocy od ${dataPoPolsku(p.metryka.wejscie_w_zycie)}`
                        : "",
                      p.metryka?.wersja_od
                        ? `wersja z ${dataPoPolsku(p.metryka.wersja_od)}`
                        : "",
                      (p.publikator || p.metryka?.publikator) || "",
                    ].filter(Boolean);
                    return (
                      <Karta key={`${p.oznaczenie}-${i}`} waga={2}>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-sm leading-snug">
                            {href ? (
                              <Link href={href} className="hover:underline">
                                {naglowek}
                              </Link>
                            ) : naglowek}
                          </p>
                        </div>
                        {p.tresc_pelna ? (
                          <Tresc
                            tekst={p.tresc_pelna}
                            fraza={wynik.fraza}
                            etykieta="Pełne brzmienie przepisu"
                            prog={PROG_PRZEPIS}
                            warstwy={p.warstwy}
                          />
                        ) : p.migawka ? (
                          <Tresc
                            tekst={p.migawka}
                            fraza={wynik.fraza}
                            etykieta="Fragment odnaleziony przez wyszukiwarkę"
                            prog={PROG_PRZEPIS}
                            warstwy={p.warstwy}
                            wstep="Fragment zwrócony przez wyszukiwarkę. Pełnego brzmienia jednostki nie udało się w tej chwili dociągnąć z bazy — poniżej dokładnie to, co baza oddała, bez skracania."
                          />
                        ) : (
                          <BrakTresci co="Pełnego brzmienia tej jednostki nie ma w bazie." />
                        )}
                        {metryka.length > 0 && (
                          <p className="text-xs text-[var(--color-text-muted)] mt-3">
                            {metryka.join(" · ")}
                          </p>
                        )}
                        {p.cytat && (
                          <p className="text-xs text-[var(--color-text-muted)] mt-1">
                            Wzór cytowania: {p.cytat}
                          </p>
                        )}
                        <Warstwy warstwy={p.warstwy} />
                        <div className="flex flex-wrap items-center gap-4 mt-3 text-xs">
                          <button
                            type="button"
                            onClick={() => szukajOrzeczenDoPrzepisu(p)}
                            className="inline-flex items-center gap-1 text-[var(--color-brand-primary)] font-medium hover:underline"
                          >
                            {typeof p.orzeczen_przypisanych === "number" && p.orzeczen_przypisanych > 0
                              ? `${p.orzeczen_przypisanych.toLocaleString("pl-PL")} ${odmiana(p.orzeczen_przypisanych, "powiązane orzeczenie", "powiązane orzeczenia", "powiązanych orzeczeń")}`
                              : "Orzeczenia do tego przepisu"}
                            <ArrowRight size={12} aria-hidden="true" />
                          </button>
                          {href && (
                            <Link href={href} className="inline-flex items-center gap-1 text-[var(--color-brand-primary)] font-medium hover:gap-1.5 transition-all">
                              Strona przepisu <ArrowRight size={12} aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </Karta>
                    );
                  })}
                </div>
              </section>
            )}

            {pokaz("orzecznictwo") && (
              <section style={{ order: pozycjaRepo("orzecznictwo") }}>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <Scale size={15} aria-hidden="true" /> Orzecznictwo ({liczby.orzecznictwo})
                </h2>
                {liczby.orzecznictwo === 0 && <PustyZakres brakOdpowiedzi={bezOdpowiedzi("orzecznictwo")} />}
                <div className="grid gap-3">
                  {(wynik.orzecznictwo as OrzeczenieNaKarcie[]).map((o, i) => {
                    const waga = wagaSadu(o.sad_typ);
                    const sad = opisSadu(o.sad, o.sad_typ);
                    const rodzaj = rodzajOrzeczenia(o.rodzaj);
                    const powiekszony = waga >= 3;
                    // Teza z wyszukiwarki bywa zapisem do 300 znakow; nazywamy to
                    // wprost, zamiast podawac skrot za pelna teze.
                    const tezaSkrocona = !o.teza_pelna && !!o.teza;
                    return (
                      <Karta key={`${o.sygnatura}-${i}`} waga={waga}>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className={powiekszony ? "text-base leading-snug" : "text-sm leading-snug"}>
                            {rodzaj && (
                              <span className="text-[var(--color-text-primary)] font-medium">{rodzaj} </span>
                            )}
                            <span className="font-semibold text-[var(--color-brand-primary)]">{o.sygnatura}</span>
                            <span className={sad.ustalony ? "text-[var(--color-text-muted)]" : "text-[var(--color-text-muted)] italic"}>
                              {" "}· {sad.tekst}
                            </span>
                            {o.data_wyroku && (
                              <span className="text-[var(--color-text-muted)]"> · {dataPoPolsku(o.data_wyroku)}</span>
                            )}
                          </p>
                          {waga >= 2 && <Odznaka tekst={sad.tekst} mocna={waga >= 3} />}
                        </div>
                        {o.teza_pelna || o.teza ? (
                          <Tresc
                            tekst={(o.teza_pelna || o.teza) as string}
                            fraza={wynik.fraza}
                            etykieta="Teza orzeczenia"
                            prog={PROG_TEZA}
                            warstwy={o.warstwy}
                            wstep={tezaSkrocona
                              ? "Zapis tezy z wyszukiwarki — baza oddaje tu do 300 znaków. Pełnej tezy nie udało się w tej chwili dociągnąć; pełne uzasadnienie jest poniżej."
                              : undefined}
                          />
                        ) : (
                          <BrakTresci co="To orzeczenie nie ma w bazie zredagowanej tezy — pełne uzasadnienie poniżej." />
                        )}
                        <PelneOrzeczenie
                          id={o.id}
                          sygnatura={o.sygnatura}
                          znakow={o.tekst_znakow}
                          fraza={wynik.fraza}
                          warstwy={o.warstwy}
                        />
                        <Powolania
                          id={o.id}
                          sygnatura={o.sygnatura}
                          fraza={wynik.fraza}
                          onOtworz={(sygnatura) => {
                            setZakladka("orzecznictwo");
                            nowaFraza(sygnatura);
                          }}
                        />
                        {nazwaDziedziny(o.dziedzina) && (
                          <p className="text-xs text-[var(--color-text-muted)] mt-3">{nazwaDziedziny(o.dziedzina)}</p>
                        )}
                        <Warstwy warstwy={o.warstwy} />
                      </Karta>
                    );
                  })}
                </div>
              </section>
            )}

            {pokaz("komentarze") && (
              <section style={{ order: pozycjaRepo("komentarze") }}>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <MessageSquareQuote size={15} aria-hidden="true" /> Komentarze ({liczby.komentarze})
                </h2>
                {liczby.komentarze === 0 && <PustyZakres brakOdpowiedzi={bezOdpowiedzi("komentarze")} />}
                <div className="grid gap-3">
                  {(wynik.komentarze as KomentarzNaKarcie[]).map((k, i) => {
                    const nazwaAktu = (k.akt || "").trim() || czytelnyAkt(k.kodeks || "");
                    const oznaczenie = [
                      k.numer_artykulu ? `Art. ${k.numer_artykulu}` : "",
                      nazwaAktu,
                    ].filter(Boolean).join(" ");
                    return (
                      <Karta key={`k-${i}`} waga={1}>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-sm leading-snug">
                            <span className="font-semibold text-[var(--color-brand-primary)]">
                              {oznaczenie || "Komentarz"}
                            </span>
                            {k.autor && <span className="text-[var(--color-text-muted)]"> · {k.autor}</span>}
                          </p>
                        </div>
                        {/* Pełna treść tylko z doczytu dopasowanego do tego trafienia (INT-07-03). */}
                        {k.tresc_pelna && !k.brak_pelnej ? (
                          <Tresc
                            tekst={k.tresc_pelna}
                            fraza={wynik.fraza}
                            etykieta="Pełna treść komentarza"
                            prog={PROG_KOMENTARZ}
                            warstwy={k.warstwy}
                          />
                        ) : k.migawka ? (
                          <Tresc
                            tekst={k.migawka}
                            fraza={wynik.fraza}
                            etykieta="Fragment komentarza"
                            prog={PROG_KOMENTARZ}
                            warstwy={k.warstwy}
                            wstep="Fragment zwrócony przez wyszukiwarkę. Pełnej treści komentarza nie udało się w tej chwili dociągnąć z bazy — poniżej dokładnie to, co baza oddała, bez skracania."
                          />
                        ) : (
                          <BrakTresci co="Pełnej treści tego komentarza nie ma w bazie." />
                        )}
                        <Warstwy warstwy={k.warstwy} />
                      </Karta>
                    );
                  })}
                </div>
              </section>
            )}

            {pokaz("linie") && (
              <section style={{ order: pozycjaRepo("linie") }}>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <GitBranch size={15} aria-hidden="true" /> Linie orzecznicze ({liczby.linie})
                </h2>
                {liczby.linie === 0 && <PustyZakres brakOdpowiedzi={bezOdpowiedzi("linie")} />}
                <div className="grid gap-3">
                  {(wynik.linie as TrafienieLinia[]).map((l, i) => {
                    const tytul = (l.tytul || "").trim();
                    // Wielokropek na koncu tytulu jest zapisem z bazy, nie naszym.
                    // Nie zdejmujemy go: urwane zdanie pokazane jako komplet byloby
                    // ukryciem braku. Zamiast tego brak nazywamy.
                    const uciety = /(…|\.\.\.)$/.test(tytul);
                    return (
                      <Karta key={`l-${i}`} waga={1}>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-sm font-semibold leading-snug text-[var(--color-brand-primary)]">
                            {tytul || "Linia orzecznicza bez zapisanego tytułu"}
                          </p>
                          {uciety && <Odznaka tekst="zapis niepełny" />}
                        </div>
                        {uciety && (
                          <p className="text-xs text-[var(--color-text-muted)] italic mb-2">
                            Tytuł tego zagadnienia zapisano w bazie w postaci uciętej — pełnego
                            brzmienia nie mamy i nie uzupełniamy go domysłem.
                          </p>
                        )}
                        {l.tresc_pelna ? (
                          <Tresc
                            tekst={l.tresc_pelna}
                            fraza={wynik.fraza}
                            etykieta="Pełne omówienie linii"
                            prog={PROG_LINIA}
                            warstwy={l.warstwy}
                          />
                        ) : l.migawka ? (
                          <Tresc
                            tekst={l.migawka}
                            fraza={wynik.fraza}
                            etykieta="Fragment opracowania linii"
                            prog={PROG_LINIA}
                            warstwy={l.warstwy}
                            wstep="Fragment zwrócony przez wyszukiwarkę. Pełnego omówienia linii orzeczniczej nie da się dziś wyświetlić: baza nie udostępnia trasy odczytu całości — to brak funkcji, nie brak danych."
                          />
                        ) : (
                          <BrakTresci co="Baza nie udostępnia treści tej linii orzeczniczej — brakuje trasy odczytu całego opracowania." />
                        )}
                        {l.autor && <p className="text-xs text-[var(--color-text-muted)] mt-3">{l.autor}</p>}
                        <Warstwy warstwy={l.warstwy} />
                      </Karta>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {razem > 0 && (
            <div className="mt-12 rounded-[var(--radius-card)] border border-[var(--color-brand-primary)]/25 bg-[var(--color-brand-50)] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold mb-0.5">To wyszukiwarka, nie analiza sprawy</p>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Zamów analizę, a system zastosuje te przepisy i orzeczenia do Twojej sytuacji.
                </p>
              </div>
              <Link
                href={`/zgloszenie?q=${encodeURIComponent(wysylane)}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors whitespace-nowrap"
              >
                Zamów analizę — od 149 zł netto <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
