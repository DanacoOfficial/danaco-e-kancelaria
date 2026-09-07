"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search, Loader2, X, BookOpen, Scale, MessageSquareQuote,
  GitBranch, ArrowRight, Sparkles, Type, Wand2,
} from "lucide-react";
import type { WynikSzukania } from "@/lib/przepisy";

type Zakladka = "wszystko" | "przepisy" | "orzecznictwo" | "komentarze" | "linie";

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

const SLUGI_AKTOW: Record<string, string> = {
  KC: "kodeks-cywilny",
  KPC: "kodeks-postepowania-cywilnego",
  KK: "kodeks-karny",
  KPK: "kodeks-postepowania-karnego",
  KP: "kodeks-pracy",
  KRO: "kodeks-rodzinny-i-opiekunczy",
  KPA: "kodeks-postepowania-administracyjnego",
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

/** Baza zwraca też akty jako długie slugi albo sygnatury Dz.U. — skracamy. */
function czytelnyAkt(akt: string): string {
  if (!akt) return "";
  const pelna = NAZWY_AKTOW[akt.toUpperCase()];
  if (pelna) return pelna;
  if (akt.length <= 12) return akt;
  if (/^DU\//.test(akt)) return akt.replace("DU/", "Dz.U. ").replace("/", "/");
  return akt
    .toLowerCase()
    .split("-")
    .map((s, i) => (i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s))
    .join(" ");
}

function odsylaczDoArtykulu(akt: string, numer: string): string | null {
  const slug = SLUGI_AKTOW[akt];
  if (!slug || !numer) return null;
  return `/przepisy/${slug}/art-${numer.toLowerCase()}`;
}

/** Podświetla w migawce słowa z zapytania — bez regexu na danych z bazy. */
function Migawka({ tekst, fraza }: { tekst: string; fraza: string }) {
  const slowa = useMemo(
    () => fraza.toLowerCase().split(/\s+/).filter((s) => s.length > 3),
    [fraza],
  );
  if (!slowa.length) return <>{tekst}</>;
  const czesci: Array<{ t: string; wyroznione: boolean }> = [];
  let bufor = "";
  for (const wyraz of tekst.split(/(\s+)/)) {
    const czysty = wyraz.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]/g, "");
    const trafiony = slowa.some((s) => czysty.startsWith(s.slice(0, Math.max(4, s.length - 2))));
    if (trafiony) {
      if (bufor) { czesci.push({ t: bufor, wyroznione: false }); bufor = ""; }
      czesci.push({ t: wyraz, wyroznione: true });
    } else {
      bufor += wyraz;
    }
  }
  if (bufor) czesci.push({ t: bufor, wyroznione: false });
  return (
    <>
      {czesci.map((c, i) =>
        c.wyroznione ? (
          <mark key={i} className="bg-[var(--color-brand-gold)]/20 text-inherit rounded px-0.5">
            {c.t}
          </mark>
        ) : (
          <span key={i}>{c.t}</span>
        ),
      )}
    </>
  );
}

function ZnacznikWarstwy({ warstwy }: { warstwy: string[] }) {
  if (!warstwy?.length) return null;
  const znaczeniowo = warstwy.includes("wektor") || warstwy.includes("lsa");
  const slowa = warstwy.includes("fts");
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      {slowa && (
        <span
          title="Trafienie po słowach z zapytania"
          className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded border border-[var(--color-border-subtle)] text-[var(--color-text-muted)]"
        >
          <Type size={9} /> słowa
        </span>
      )}
      {znaczeniowo && (
        <span
          title="Trafienie po znaczeniu — dokument nie musi zawierać tych samych słów"
          className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded border border-[var(--color-brand-primary)]/30 text-[var(--color-brand-primary)]"
        >
          <Sparkles size={9} /> znaczenie
        </span>
      )}
    </span>
  );
}

function Karta({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 hover:border-[var(--color-brand-primary)]/35 transition-colors">
      {children}
    </div>
  );
}

export default function Wyszukiwarka({ zapytaniePoczatkowe }: { zapytaniePoczatkowe: string }) {
  const [fraza, setFraza] = useState(zapytaniePoczatkowe);
  const [wysylane, setWysylane] = useState(zapytaniePoczatkowe);
  const [wynik, setWynik] = useState<WynikSzukania | null>(null);
  const [ladowanie, setLadowanie] = useState(false);
  const [blad, setBlad] = useState("");
  const [zakladka, setZakladka] = useState<Zakladka>("wszystko");
  const poleRef = useRef<HTMLInputElement>(null);
  const biegRef = useRef(0);
  const [asystent, setAsystent] = useState<string>("");
  const [asystentLad, setAsystentLad] = useState(false);
  const [asystentBlad, setAsystentBlad] = useState("");

  const zapytajAsystenta = useCallback(async (zrodlo: WynikSzukania | null) => {
    const wynik = zrodlo;
    if (!wynik) return;
    setAsystentLad(true);
    setAsystentBlad("");
    // Do asystenta idzie tylko to, co baza juz zwrocila — po kilka trafien
    // z kazdej kategorii, z etykieta i migawka. Model orientuje w wynikach,
    // nie siega poza nie.
    const trafienia = [
      ...wynik.przepisy.slice(0, 4).map((p) => ({ typ: "przepis", etykieta: `Art. ${p.numer} ${p.akt_skrot}`, migawka: p.migawka })),
      ...wynik.orzecznictwo.slice(0, 4).map((o) => ({ typ: "orzeczenie", etykieta: o.sygnatura, migawka: o.teza || o.migawka })),
      ...wynik.komentarze.slice(0, 2).map((k) => ({ typ: "komentarz", etykieta: `${k.kodeks ?? ""} ${k.numer_artykulu ? "art. " + k.numer_artykulu : ""}`.trim(), migawka: k.migawka })),
    ];
    try {
      const res = await fetch("/api/przepisy/asystent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zapytanie: wynik.fraza, trafienia }),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; odpowiedz?: string; error?: string };
      if (!d.ok || !d.odpowiedz) setAsystentBlad(d.error || "Asystent nie odpowiedział.");
      else setAsystent(d.odpowiedz);
    } catch {
      setAsystentBlad("Brak połączenia z asystentem.");
    } finally {
      setAsystentLad(false);
    }
  }, []);

  const szukaj = useCallback(async (q: string) => {
    const czyste = q.trim();
    if (czyste.length < 3) {
      setBlad("Wpisz co najmniej trzy znaki.");
      setWynik(null);
      return;
    }
    const bieg = ++biegRef.current;
    setLadowanie(true);
    setBlad("");
    setAsystent(""); setAsystentBlad("");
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
        setZakladka("wszystko");
        // Omowienie startuje samo — uzytkownik pisze pytanie i dostaje wyniki
        // wraz z komentarzem, zamiast klikac drugi przycisk po wynikach.
        const razemTrafien =
          d.wynik.przepisy.length + d.wynik.orzecznictwo.length +
          d.wynik.komentarze.length + d.wynik.linie.length;
        if (razemTrafien > 0) void zapytajAsystenta(d.wynik);
      }
    } catch {
      if (bieg === biegRef.current) {
        setBlad("Brak połączenia z serwerem.");
        setWynik(null);
      }
    } finally {
      if (bieg === biegRef.current) setLadowanie(false);
    }
  }, [zapytajAsystenta]);

  // Zapytanie żyje w adresie — wynik da się wysłać komuś odsyłaczem,
  // a przyciski wstecz i dalej działają jak wszędzie indziej.
  useEffect(() => {
    if (zapytaniePoczatkowe.trim().length >= 3) void szukaj(zapytaniePoczatkowe);
    else poleRef.current?.focus();
  }, [zapytaniePoczatkowe, szukaj]);


  function wyslij(e: React.FormEvent) {
    e.preventDefault();
    const q = fraza.trim();
    setWysylane(q);
    const adres = q ? `/przepisy/szukaj?q=${encodeURIComponent(q)}` : "/przepisy/szukaj";
    window.history.replaceState(null, "", adres);
    void szukaj(q);
  }

  const liczby = useMemo(() => ({
    przepisy: wynik?.przepisy.length ?? 0,
    orzecznictwo: wynik?.orzecznictwo.length ?? 0,
    komentarze: wynik?.komentarze.length ?? 0,
    linie: wynik?.linie.length ?? 0,
  }), [wynik]);

  const razem = liczby.przepisy + liczby.orzecznictwo + liczby.komentarze + liczby.linie;
  const pokaz = (co: Zakladka) => zakladka === "wszystko" || zakladka === co;

  return (
    <div>
      {/* Pole wyszukiwania */}
      <form onSubmit={wyslij} className="relative mb-4">
        <label htmlFor="pole-szukania" className="sr-only">
          Szukaj w bazie prawa Danaco LEX
        </label>
        <Search
          size={20}
          aria-hidden="true"
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] pointer-events-none"
        />
        <input
          id="pole-szukania"
          ref={poleRef}
          value={fraza}
          onChange={(e) => setFraza(e.target.value)}
          placeholder="Opisz zagadnienie własnymi słowami — np. przedawnienie długu z pożyczki"
          className="w-full pl-12 pr-28 py-4 rounded-[var(--radius-input)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-base focus:outline-none focus:border-[var(--color-brand-primary)] transition-colors"
          autoComplete="off"
          enterKeyHint="search"
        />
        {fraza && (
          <button
            type="button"
            onClick={() => { setFraza(""); poleRef.current?.focus(); }}
            aria-label="Wyczyść pole"
            className="absolute right-[104px] top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-bg-page)] transition-colors"
          >
            <X size={16} />
          </button>
        )}
        <button
          type="submit"
          disabled={ladowanie}
          className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-60"
        >
          {ladowanie ? <Loader2 size={15} className="animate-spin" /> : null}
          Szukaj
        </button>
      </form>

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
                  setFraza(p);
                  setWysylane(p);
                  window.history.replaceState(null, "", `/przepisy/szukaj?q=${encodeURIComponent(p)}`);
                  void szukaj(p);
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
          {!asystent && !asystentLad && asystentBlad && (
            <button
              onClick={() => void zapytajAsystenta(wynik)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-brand-primary)]/40 text-sm font-medium text-[var(--color-brand-primary)] hover:bg-[var(--color-brand-primary)]/[0.06] transition-colors"
            >
              <Wand2 size={15} aria-hidden="true" /> Spróbuj ponownie
            </button>
          )}
          {asystent && (
            <div className="flex items-start gap-2.5">
              <Wand2 size={16} className="text-[var(--color-brand-primary)] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm leading-relaxed text-[var(--color-text-primary)]">{asystent}</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1.5">
                  Wskazówka asystenta na podstawie powyższych trafień — to nie porada prawna.
                </p>
              </div>
            </div>
          )}
          {asystentBlad && <p className="text-sm text-[var(--color-error)]">{asystentBlad}</p>}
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
              <p className="text-lg font-semibold mb-2">Brak trafień dla „{wynik.fraza}"</p>
              <p className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
                Spróbuj krótszego opisu albo innych słów. Baza szuka też po znaczeniu,
                więc pomaga opisanie sytuacji zamiast pojedynczego terminu.
              </p>
            </div>
          )}

          <div className="space-y-10">
            {pokaz("przepisy") && liczby.przepisy > 0 && (
              <section>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <BookOpen size={15} aria-hidden="true" /> Przepisy ({liczby.przepisy})
                </h2>
                <div className="grid gap-3">
                  {wynik.przepisy.map((p, i) => {
                    const href = odsylaczDoArtykulu(p.akt_skrot, p.numer);
                    const naglowek = (
                      <>
                        <span className="font-semibold text-[var(--color-brand-primary)]">
                          {p.numer ? `Art. ${p.numer}` : ""} {czytelnyAkt(p.akt_skrot)}
                        </span>
                        {p.tytul && <span className="text-[var(--color-text-primary)]"> — {p.tytul}</span>}
                      </>
                    );
                    return (
                      <Karta key={`${p.oznaczenie}-${i}`}>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-sm leading-snug">
                            {href ? (
                              <Link href={href} className="hover:underline">
                                {naglowek}
                              </Link>
                            ) : naglowek}
                          </p>
                          <ZnacznikWarstwy warstwy={p.warstwy} />
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed line-clamp-4">
                          <Migawka tekst={p.migawka} fraza={wynik.fraza} />
                        </p>
                        <div className="flex items-center gap-4 mt-3 text-xs text-[var(--color-text-muted)]">
                          {typeof p.orzeczen_przypisanych === "number" && p.orzeczen_przypisanych > 0 && (
                            <span>{p.orzeczen_przypisanych} powiązanych orzeczeń</span>
                          )}
                          {href && (
                            <Link href={href} className="inline-flex items-center gap-1 text-[var(--color-brand-primary)] font-medium hover:gap-1.5 transition-all">
                              Pełna treść <ArrowRight size={12} aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </Karta>
                    );
                  })}
                </div>
              </section>
            )}

            {pokaz("orzecznictwo") && liczby.orzecznictwo > 0 && (
              <section>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <Scale size={15} aria-hidden="true" /> Orzecznictwo ({liczby.orzecznictwo})
                </h2>
                <div className="grid gap-3">
                  {wynik.orzecznictwo.map((o, i) => (
                    <Karta key={`${o.sygnatura}-${i}`}>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <p className="text-sm leading-snug">
                          <span className="font-semibold text-[var(--color-brand-primary)]">{o.sygnatura}</span>
                          {o.sad_typ && <span className="text-[var(--color-text-muted)]"> · {o.sad_typ}</span>}
                          {o.data_wyroku && <span className="text-[var(--color-text-muted)]"> · {o.data_wyroku}</span>}
                        </p>
                        <ZnacznikWarstwy warstwy={o.warstwy} />
                      </div>
                      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed line-clamp-4">
                        <Migawka tekst={o.teza || o.migawka} fraza={wynik.fraza} />
                      </p>
                      {o.dziedzina && (
                        <p className="text-xs text-[var(--color-text-muted)] mt-3">{o.dziedzina}</p>
                      )}
                    </Karta>
                  ))}
                </div>
              </section>
            )}

            {pokaz("komentarze") && liczby.komentarze > 0 && (
              <section>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <MessageSquareQuote size={15} aria-hidden="true" /> Komentarze ({liczby.komentarze})
                </h2>
                <div className="grid gap-3">
                  {wynik.komentarze.map((k, i) => (
                    <Karta key={`k-${i}`}>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <p className="text-sm leading-snug">
                          <span className="font-semibold text-[var(--color-brand-primary)]">
                            {k.kodeks} {k.numer_artykulu ? `art. ${k.numer_artykulu}` : ""}
                          </span>
                          {k.autor && <span className="text-[var(--color-text-muted)]"> · {k.autor}</span>}
                        </p>
                        <ZnacznikWarstwy warstwy={k.warstwy} />
                      </div>
                      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed line-clamp-4">
                        <Migawka tekst={k.migawka} fraza={wynik.fraza} />
                      </p>
                    </Karta>
                  ))}
                </div>
              </section>
            )}

            {pokaz("linie") && liczby.linie > 0 && (
              <section>
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-3">
                  <GitBranch size={15} aria-hidden="true" /> Linie orzecznicze ({liczby.linie})
                </h2>
                <div className="grid gap-3">
                  {wynik.linie.map((l, i) => (
                    <Karta key={`l-${i}`}>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <p className="text-sm font-semibold leading-snug text-[var(--color-brand-primary)]">
                          {l.tytul || l.zagadnienie || "Linia orzecznicza"}
                        </p>
                        <ZnacznikWarstwy warstwy={l.warstwy} />
                      </div>
                      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed line-clamp-4">
                        <Migawka tekst={l.migawka} fraza={wynik.fraza} />
                      </p>
                      {l.autor && <p className="text-xs text-[var(--color-text-muted)] mt-3">{l.autor}</p>}
                    </Karta>
                  ))}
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
                Zamów analizę — od 149 zł <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
