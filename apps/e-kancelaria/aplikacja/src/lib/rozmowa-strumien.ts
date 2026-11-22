// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Petla rozmowy i strumien zdarzen SSE. Jedno miejsce dla obu tras
// (`/api/przepisy/rozmowa` i `/api/przepisy/rozmowa/odpowiedz`).
//
// Kolejnosc kroku jest wymuszona budzetem, nie zyczeniem:
//  1. runda sondujaca przez `szukajWBazie` (pomiar 05.09.2026: 2,1 s na cztery zakresy)
//     — dzieki temu pierwszy widoczny wynik pada grubo ponizej 20 s z par. 2.3,
//  2. `lex.rozbior` liczony Z TEGO, co baza zwrocila (a nie ze slownika slow),
//  3. `lex.pytanie` tylko wtedy, gdy zbior naprawde sie rozszczepia (skutek liczbowy),
//  4. kolejne rundy z warunkami stopu,
//  5. `lex.analiza` z engine (61–97 s) — dociera pozniej, wyniki juz stoja na ekranie,
//  6. `lex.zakonczono` z powodem podanym uzytkownikowi zawsze.

import { materialOmowienia, szukajWBazie, ZAKRESY_SZUKANIA, type WynikSzukania, type ZakresSzukania } from "@/lib/przepisy";
import {
  BUDZET,
  powodTekst,
  REPOZYTORIA,
  ZASTRZEZENIE,
  type PowodZakonczenia,
  type Ramka,
  type Repozytorium,
} from "@/lib/rozmowa-kontrakt";
import { dopiszTrafieniaEngine, rozbierz, zbudujDopytanie, zbudujRejestr } from "@/lib/rozmowa-rejestr";
import { zapiszRamke, type Sesja } from "@/lib/rozmowa-sesja";
import { instrukcjaPoprawki, wywolajEngine } from "@/lib/lex-analysis-client";
import { sprawdzAnalize, zlozAnalize } from "@/lib/rozmowa-walidator";

const KODOWANIE = new TextEncoder();

function ramkaSSE(nr: number, ramka: Ramka): Uint8Array {
  return KODOWANIE.encode(`id: ${nr}\nevent: ${ramka.typ}\ndata: ${JSON.stringify(ramka)}\n\n`);
}

function teraz(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** Rekordy oddajemy tak, jak przyszly z bazy — serwer NIE ucina tresci (par. 10). */
function rekordy(w: WynikSzukania, r: Repozytorium): Array<Record<string, unknown>> {
  return (w[r as ZakresSzukania] as unknown as Array<Record<string, unknown>>) ?? [];
}

export interface OpcjeStrumienia {
  /** Kontynuacja po odpowiedzi na pytanie — pomija ponowny rozbior. */
  kontynuacja?: boolean;
  /** Uzytkownik pominal pytanie: wyszukiwanie wariantowe, oznaczone w odpowiedzi. */
  pominieto?: boolean;
  /** Tekst dopisany przez uzytkownika w polu wlasnym albo w polu kontynuacji. */
  dopisek?: string;
  /** Wywolywane raz, gdy omowienie nie powstalo (engine niedostepny, przerwana rozmowa): zwrot zapytania AI. */
  poNiepowodzeniu?: () => void | Promise<void>;
}

export function zbudujStrumien(s: Sesja, opcje: OpcjeStrumienia = {}): ReadableStream<Uint8Array> {
  const start = Date.now();
  // Rozłączenie klienta przerywa pętlę i bieg engine; bez tego engine pracował do 180 s dla nikogo.
  const przerwanie = new AbortController();
  let zwrocono = false;
  let omowienieWyslane = false;
  const niepowodzenie = async () => {
    if (zwrocono || !opcje.poNiepowodzeniu) return;
    zwrocono = true;
    try { await opcje.poNiepowodzeniu(); } catch { /* zwrot jest najlepszym wysilkiem */ }
  };

  return new ReadableStream<Uint8Array>({
    cancel() {
      przerwanie.abort();
      // Rozmowa przerwana przed omówieniem oddaje zapytanie AI.
      if (!omowienieWyslane) void niepowodzenie();
    },
    async start(sterownik) {
      const puls = setInterval(() => {
        try {
          sterownik.enqueue(KODOWANIE.encode(": puls\n\n"));
        } catch {
          clearInterval(puls);
        }
      }, BUDZET.sse_puls_s * 1000);

      const wyslij = (r: Ramka) => {
        const nr = zapiszRamke(s, r);
        (r as { nr: number }).nr = nr;
        sterownik.enqueue(ramkaSSE(nr, r));
      };

      try {
        sterownik.enqueue(KODOWANIE.encode(`retry: ${BUDZET.sse_retry_ms}\n\n`));

        const fraza = opcje.dopisek ? `${s.fraza} ${opcje.dopisek}`.trim().slice(0, 300) : s.fraza;
        let ostatniWynik: WynikSzukania | null = null;
        let bezPostepu = 0;
        let powod: PowodZakonczenia | null = null;

        // ── Rundy ────────────────────────────────────────────────────────
        while (s.rund < s.rund_maks) {
          if (przerwanie.signal.aborted) return;
          const uplyw = Date.now() - start;
          if (uplyw > BUDZET.czas_calkowity_s * 1000) { powod = "limit_czasu"; break; }

          s.rund += 1;
          s.stan = "przeszukiwanie";
          const zakresy = s.zbiory as unknown as ZakresSzukania[];
          const zapytanie = {
            zapytanie: fraza,
            zbiory: zakresy,
            filtry: s.filtry,
            limit: BUDZET.limit_domyslny,
            od: 0,
          };

          const wynik = await szukajWBazie(fraza, BUDZET.limit_domyslny, {
            zakresy,
            filtry: s.filtry,
          });
          s.wywolan_szukaj += 1;
          s.zapytania_wykonane.push(zapytanie);

          if (!wynik) {
            wyslij({
              typ: "lex.blad", id_sesji: s.id, nr: 0, czas: teraz(),
              kod: "api_niedostepne",
              komunikat: "Baza Danaco LEX nie odpowiedziała na to zapytanie.",
              mozna_ponowic: true,
            });
            powod = "brak_postepu";
            break;
          }
          ostatniWynik = wynik;

          // Rejestr rosnie o nowe pozycje; stare zostaja (przypisy z poprzednich rund).
          const { pozycje } = zbudujRejestr(wynik);
          let nowych = 0;
          for (const [id, poz] of pozycje) {
            if (!s.widziane.has(id)) { s.widziane.add(id); nowych += 1; }
            s.rejestr.set(id, poz);
          }

          // Rozbior — po pierwszej rundzie, bo `wartosc_rozpoznana` ma pochodzic
          // z bazy, a nie z domyslu nad sama fraza.
          if (s.rund === 1 && !opcje.kontynuacja) {
            s.stan = "rozbior";
            const r = rozbierz(fraza, wynik);
            s.rund_maks = r.zlozone ? BUDZET.rundy_maks_zlozone : BUDZET.rundy_maks;
            wyslij({
              typ: "lex.rozbior", id_sesji: s.id, nr: 0, czas: teraz(),
              wymiary: r.wymiary,
              ocena_okreslonosci: r.ocena,
              okreslonosc_slownie: r.slownie,
              zbiory_planowane: r.zbiory,
              zlozone: r.zlozone,
            });
          }

          const trafienRundy = REPOZYTORIA.reduce((n, r) => n + rekordy(wynik, r).length, 0);
          wyslij({
            typ: "lex.postep_wyszukiwania", id_sesji: s.id, nr: 0, czas: teraz(),
            numer_rundy: s.rund,
            rund_maks: s.rund_maks,
            zapytanie_wykonane: zapytanie,
            liczba_trafien: trafienRundy,
            liczba_nowych: nowych,
            opis: `runda ${s.rund}/${s.rund_maks} — ${opisRundy(s, fraza)}`,
            wymiary_pokryte: [...s.rejestr.values()].map((p) => p.repozytorium),
            czas_od_startu_ms: Date.now() - start,
          });

          // Trafienia czastkowe — kazde repozytorium osobno, takze puste.
          for (const r of REPOZYTORIA) {
            const lista = rekordy(wynik, r);
            s.liczby[r] = lista.length;
            const opis = wynik.stronicowanie?.[r as ZakresSzukania];
            wyslij({
              typ: "lex.trafienia_czastkowe", id_sesji: s.id, nr: 0, czas: teraz(),
              repozytorium: r,
              numer_rundy: s.rund,
              rekordy: lista,
              // `laczna_w_bazie` jest w tej trasie zawsze null — baza nie podaje
              // liczby trafien dla wyszukiwania hybrydowego (przepisy.ts).
              // Dlatego licznik na ekranie ma jawny zakres, a nie udaje calosci.
              liczba_wszystkich_w_repozytorium: opis?.laczna_w_bazie ?? opis?.dopasowanych_w_oknie ?? lista.length,
              zakres_liczby: opis?.laczna_w_bazie == null ? "okno" : "baza",
              pokazano_od: opis?.od ?? 0,
              przyrostowo: s.rund > 1,
            });
          }

          // ── Pytanie doprecyzowujace ───────────────────────────────────
          if (
            s.rund === 1 &&
            !opcje.kontynuacja &&
            !opcje.pominieto &&
            s.pytan_zadanych < BUDZET.pytania_maks_sesja
          ) {
            const d = zbudujDopytanie(wynik);
            if (d) {
              s.pytan_zadanych += 1;
              s.stan = "dopytanie";
              s.pytanie_otwarte = {
                id_pytania: `p${s.pytan_zadanych}`,
                wymiar: d.wymiar,
                wystawione_ms: Date.now(),
                numer: s.pytan_zadanych,
              };
              wyslij({
                typ: "lex.pytanie", id_sesji: s.id, nr: 0, czas: teraz(),
                id_pytania: s.pytanie_otwarte.id_pytania,
                tresc: d.tresc,
                opcje: d.opcje,
                czy_mozna_pominac: true,
                pole_wlasne: true,
                zmienia_zbior: true,
                czym_zmienia: d.czym_zmienia,
                numer_pytania: s.pytan_zadanych,
              });
              // Strumien konczy sie na pytaniu. Odpowiedz otwiera nowy strumien
              // trasa `/rozmowa/odpowiedz` — sesja zyje dalej, wyniki zostaja na ekranie.
              // Zapytanie AI rozliczone przy otwarciu wraca, gdy omowienie po odpowiedzi nie powstanie.
              s.zwrot_oczekujacy = opcje.poNiepowodzeniu ?? null;
              omowienieWyslane = true;
              clearInterval(puls);
              sterownik.close();
              return;
            }
          }

          if (nowych === 0) bezPostepu += 1; else bezPostepu = 0;
          if (bezPostepu >= BUDZET.brak_postepu_rund) { powod = "brak_postepu"; break; }

          // Pokrycie: kazde repozytorium, ktore baza w ogole obsluzyla, ma trafienie.
          const obsluzone = REPOZYTORIA.filter((r) => !wynik.zakresy_bez_odpowiedzi.includes(r as ZakresSzukania));
          if (obsluzone.every((r) => s.liczby[r] > 0)) { powod = "pokrycie"; break; }

          if (s.wywolan_szukaj >= BUDZET.limit_maks) { powod = "budzet"; break; }
        }
        if (!powod) powod = "limit_rund";

        // ── Omowienie ────────────────────────────────────────────────────
        s.stan = "selekcja";
        const wariantowe = s.wariantowe || !!opcje.pominieto;
        let budzetNiepelny = false;
        let braki: string[] = [];

        if (ostatniWynik) {
          const material = materialOmowienia(ostatniWynik);
          budzetNiepelny = material.pozycje.some((p) => !p.calosc) || material.pominieto.length > 0;
          braki = REPOZYTORIA.filter((r) => s.liczby[r] === 0);
        }

        s.stan = "odpowiedz";
        if (przerwanie.signal.aborted) return;

        // Kontrakt dopuszcza JEDNA runde poprawki przed twardym odrzuceniem.
        // Runda jest wykonywana naprawde — pole `poprawek` podaje, ile ich bylo,
        // a nie ile ich przewiduje kontrakt.
        let engine = await wywolajEngine({
          pytanie: fraza,
          zakres: "wszystko",
          kontekst: opcje.dopisek ? `Doprecyzowanie użytkownika: ${opcje.dopisek}` : "",
          sygnal: przerwanie.signal,
        });
        s.wywolan_modelu += 1;

        let poprawek = 0;
        let analiza: ReturnType<typeof zlozAnalize>["analiza"] | null = null;
        let rejestrPrzypisow: Array<{ nr: number; trafienie: string }> = [];
        let kontrola = { przeszla: false, naruszenia: [] as Array<{ kod: string; szczegol: string }> };

        while (engine.ok && engine.wynik) {
          dopiszTrafieniaEngine(s.rejestr, engine.wynik);
          const zlozone = zlozAnalize(engine.wynik.odpowiedz || [], s.rejestr, {
            budzetNiepelny,
            brakiRepozytoriow: braki,
            kierunek: (engine.wynik.dalej || [])[0] || null,
          });
          analiza = zlozone.analiza;
          rejestrPrzypisow = zlozone.rejestr_przypisow;
          kontrola = sprawdzAnalize(analiza, s.rejestr, budzetNiepelny);
          if (kontrola.przeszla || poprawek >= BUDZET.poprawek_walidatora_maks) break;

          if (przerwanie.signal.aborted) return;
          poprawek += 1;
          const sygnatury = [...s.rejestr.values()]
            .filter((x) => x.sygnatura).map((x) => x.sygnatura as string).slice(0, 12);
          const artykuly = [...s.rejestr.values()]
            .filter((x) => x.repozytorium === "przepisy").map((x) => x.etykieta).slice(0, 12);
          const braki_kontroli = kontrola.naruszenia.map((x) => `${x.kod} (${x.szczegol})`);
          engine = await wywolajEngine({
            pytanie: fraza,
            zakres: "wszystko",
            kontekst: instrukcjaPoprawki(braki_kontroli, sygnatury, artykuly),
            sygnal: przerwanie.signal,
          });
          s.wywolan_modelu += 1;
        }

        // Sugerowane pytania dalsze — cala lista z engine, nie tylko pierwsza
        // pozycja (§ 5.4 pkt 6). Piec sztuk to gorna granica jednego ekranu.
        const pytaniaDalsze = (engine.wynik?.dalej || [])
          .map((x) => String(x).trim())
          .filter(Boolean)
          .slice(0, 5);

        if (przerwanie.signal.aborted) return;
        if (!engine.ok || !engine.wynik) {
          await niepowodzenie();
          wyslij({
            typ: "lex.blad", id_sesji: s.id, nr: 0, czas: teraz(),
            kod: engine.kod === "przekroczony_czas" ? "przeciazenie" : "api_niedostepne",
            komunikat:
              engine.kod === "przekroczony_czas"
                ? "Omówienie nie wróciło w wyznaczonym czasie. Wyniki z bazy poniżej są kompletne."
                : "Engine omówienia jest chwilowo niedostępny. Wyniki z bazy poniżej są kompletne.",
            mozna_ponowic: true,
          });
        } else if (analiza) {
          if (!kontrola.przeszla) {
            // Kontrakt: jedna runda poprawki, po niej twarde odrzucenie CALEGO
            // omowienia. Wyniki repozytoriow zostaja — pochodza z bazy, nie z modelu.
            // Odrzucone omowienie to rozmowa bez omowienia: zapytanie AI wraca.
            await niepowodzenie();
            wyslij({
              typ: "lex.analiza", id_sesji: s.id, nr: 0, czas: teraz(),
              sekcje: pusteSekcje(braki),
              rejestr_przypisow: [],
              kolejnosc_repozytoriow: kolejnosc(s),
              wariantowe,
              budzet_niepelny: budzetNiepelny,
              zastrzezenie: ZASTRZEZENIE,
              pytania_dalsze: pytaniaDalsze,
              walidacja: { u2: "nieudana", poprawek, naruszenia: kontrola.naruszenia.map((x) => x.kod) },
            });
            wyslij({
              typ: "lex.blad", id_sesji: s.id, nr: 0, czas: teraz(),
              kod: "walidacja_nieudana",
              komunikat:
                "Omówienie nie przeszło kontroli źródeł i zostało odrzucone w całości. " +
                "Wyniki poniżej pochodzą wprost z bazy i są nienaruszone.",
              mozna_ponowic: true,
            });
          } else {
            omowienieWyslane = true;
            wyslij({
              typ: "lex.analiza", id_sesji: s.id, nr: 0, czas: teraz(),
              sekcje: analiza,
              rejestr_przypisow: rejestrPrzypisow,
              kolejnosc_repozytoriow: kolejnosc(s),
              wariantowe,
              budzet_niepelny: budzetNiepelny,
              zastrzezenie: ZASTRZEZENIE,
              pytania_dalsze: pytaniaDalsze,
              walidacja: { u2: "przeszla", poprawek },
            });
          }
        }

        const czasMs = Date.now() - start;
        wyslij({
          typ: "lex.zakonczono", id_sesji: s.id, nr: 0, czas: teraz(),
          powod,
          powod_tekst: powodTekst(powod, s.rund, Math.round(czasMs / 1000), s.rund_maks),
          rund_wykonanych: s.rund,
          czas_calkowity_ms: czasMs,
          trafien_lacznie: s.widziane.size,
          zapytania_wykonane: s.zapytania_wykonane,
          zuzycie: {
            tokeny_wej: 0,
            tokeny_wyj: 0,
            wywolan_modelu: s.wywolan_modelu,
            wywolan_szukaj: s.wywolan_szukaj,
          },
        });
        s.stan = "zamknieta";
        s.powod = powod;
      } catch (e) {
        console.error("Rozmowa przerwana:", e);
        await niepowodzenie();
        try {
          wyslij({
            typ: "lex.blad", id_sesji: s.id, nr: 0, czas: teraz(),
            kod: "api_niedostepne",
            komunikat: "Rozmowa została przerwana. Spróbuj ponownie.",
            mozna_ponowic: true,
          });
        } catch { /* strumien juz zamkniety */ }
      } finally {
        clearInterval(puls);
        try { sterownik.close(); } catch { /* juz zamkniety */ }
      }
    },
  });
}

/** Kolejnosc repozytoriow ustala model — dzis zastepczo liczba trafien, malejaco.
 *  Wszystkie cztery zawsze, takze puste (kontrakt: dlugosc 4). */
function kolejnosc(s: Sesja): Repozytorium[] {
  return [...REPOZYTORIA].sort((a, b) => s.liczby[b] - s.liczby[a]);
}

function opisRundy(s: Sesja, fraza: string): string {
  const f = Object.entries(s.filtry).filter(([, v]) => v && (!Array.isArray(v) || v.length));
  const zawezenie = f.length ? ` z zawężeniem ${f.map(([k, v]) => `${k}=${Array.isArray(v) ? v.join("/") : v}`).join(", ")}` : "";
  return `szukam w bazie „${fraza.slice(0, 90)}”${zawezenie}`;
}

function pusteSekcje(braki: string[]) {
  const puste = { zdanie: "", przypisy: [] };
  return {
    ustalenie: puste,
    podstawa: puste,
    warunek: puste,
    orzecznictwo: { ...puste, stanowisko: "brak" as const },
    luka: {
      obecna: true,
      zdanie: braki.length
        ? `Omówienia nie ma: kontrola źródeł je odrzuciła. W bazie nie znaleziono materiału w repozytoriach: ${braki.join(", ")}.`
        : "Omówienia nie ma: kontrola źródeł je odrzuciła. Wyniki poniżej pochodzą wprost z bazy.",
      przypisy: [],
    },
    kierunek: { obecna: false, zdanie: "brak", przypisy: [] },
  };
}

export { ZAKRESY_SZUKANIA };
