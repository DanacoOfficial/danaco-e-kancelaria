// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { sprawdzAnalize, sprawdzZdanie, zlozAnalize, ZDANIE_BRAK_ORZECZEN } from "./rozmowa-walidator";
import { dopiszTrafieniaEngine, normalizujNumer, normalizujSygnature, type PozycjaRejestru } from "./rozmowa-rejestr";
import type { Analiza } from "./rozmowa-kontrakt";

// Rejestr zbudowany tak, jak buduje go serwer: z odpowiedzi bazy.
// Wartosci pochodza z prawdziwego biegu 05.09.2026 (fraza „przedawnienie
// roszczenia o zaplate wynagrodzenia z umowy o dzielo").
function rejestrProbny(): Map<string, PozycjaRejestru> {
  const m = new Map<string, PozycjaRejestru>();
  m.set("przepis:KC:646", {
    identyfikator: "przepis:KC:646", repozytorium: "przepisy",
    etykieta: "art. 646 KC", akt: "KC", numer: "646", znakow: 385, zrodlo: "okno",
  });
  m.set("przepis:KC:118", {
    identyfikator: "przepis:KC:118", repozytorium: "przepisy",
    etykieta: "art. 118 KC", akt: "KC", numer: "118", znakow: 385, zrodlo: "okno",
  });
  m.set("orzeczenie:2530071", {
    identyfikator: "orzeczenie:2530071", repozytorium: "orzecznictwo",
    etykieta: "III CSK 357/06", sygnatura: "III CSK 357/06", znakow: 660, zrodlo: "okno",
  });
  return m;
}

const PRZYPIS_KC646 = [{ nr: 1, trafienie: "przepis:KC:646" }];

describe("normalizacja", () => {
  it("sygnature sprowadza do postaci kontraktowej", () => {
    expect(normalizujSygnature("  iii csk  357/06 .")).toBe("III CSK 357/06");
  });
  it("numer artykulu sprowadza indeks gorny i nawias do daszka", () => {
    expect(normalizujNumer("505³⁷")).toBe("505^37");
    expect(normalizujNumer("1029(1)")).toBe("1029^1");
    expect(normalizujNumer("21(1)")).toBe("21^1");
  });
  it("rozroznia art. 1029(1) od art. 10291", () => {
    expect(normalizujNumer("1029(1)")).not.toBe(normalizujNumer("10291"));
  });
});

describe("U2 — zdanie wobec rejestru", () => {
  const r = rejestrProbny();

  it("przepuszcza zdanie z artykulem i aktem ze zbioru", () => {
    const n = sprawdzZdanie(
      "Roszczenia z umowy o dzieło przedawniają się z upływem lat dwóch, jak stanowi art. 646 Kodeksu cywilnego.",
      PRZYPIS_KC646, r, true,
    );
    expect(n).toEqual([]);
  });

  it("odrzuca sygnature ZMYSLONA", () => {
    const n = sprawdzZdanie(
      "Tak przyjął Sąd Najwyższy w wyroku IX ZZZ 999/99, wskazując na dwuletni termin.",
      PRZYPIS_KC646, r, true,
    );
    expect(n.map((x) => x.kod)).toContain("sygnatura_spoza_zbioru");
  });

  it("odrzuca sygnature PRAWDZIWA, ale spoza tej sesji", () => {
    const n = sprawdzZdanie(
      "Odmiennie orzekł Sąd Najwyższy w wyroku III CZP 29/16, przyjmując termin trzyletni.",
      PRZYPIS_KC646, r, true,
    );
    expect(n.map((x) => x.kod)).toContain("sygnatura_spoza_zbioru");
  });

  it("odrzuca artykul spoza zbioru", () => {
    const n = sprawdzZdanie(
      "Podstawą jest art. 751 Kodeksu cywilnego, który przewiduje termin dwuletni.",
      PRZYPIS_KC646, r, true,
    );
    expect(n.map((x) => x.kod)).toContain("artykul_spoza_zbioru");
  });

  it("odrzuca artykul bez wskazania aktu", () => {
    const n = sprawdzZdanie(
      "Termin przedawnienia wynosi dwa lata zgodnie z art. 646, liczone od oddania dzieła.",
      PRZYPIS_KC646, r, true,
    );
    expect(n.map((x) => x.kod)).toContain("artykul_bez_aktu");
  });

  it("odrzuca przypis do nieistniejacego identyfikatora", () => {
    const n = sprawdzZdanie(
      "Roszczenia przedawniają się z upływem lat dwóch, jak stanowi art. 646 Kodeksu cywilnego.",
      [{ nr: 1, trafienie: "przepis:KC:99999" }], r, true,
    );
    expect(n.map((x) => x.kod)).toContain("przypis_spoza_rejestru");
  });

  it("odrzuca zdanie bez przypisu tam, gdzie przypis jest wymagany", () => {
    const n = sprawdzZdanie(
      "Roszczenia przedawniają się z upływem lat dwóch od dnia oddania dzieła stronie.",
      [], r, true,
    );
    expect(n.map((x) => x.kod)).toContain("brak_przypisu");
  });

  it("odrzuca kazdy zwrot asekuracyjny", () => {
    const zwroty = [
      "zależy od okoliczności", "warto skonsultować", "każdy przypadek jest inny",
      "trudno jednoznacznie", "może się okazać", "w zależności od sytuacji",
      "należy rozważyć", "wskazane jest zasięgnięcie",
    ];
    for (const z of zwroty) {
      const n = sprawdzZdanie(
        `Termin dwóch lat z art. 646 Kodeksu cywilnego, ale ${z} w tej materii.`,
        PRZYPIS_KC646, r, true,
      );
      expect(n.map((x) => x.kod), z).toContain("zwrot_asekuracyjny");
    }
  });

  it("odrzuca zdanie o terminie bez wartosci liczbowej", () => {
    const n = sprawdzZdanie(
      "Termin przedawnienia biegnie od oddania dzieła wedle art. 646 Kodeksu cywilnego.",
      PRZYPIS_KC646, r, true,
    );
    expect(n.map((x) => x.kod)).toContain("brak_wartosci_liczbowej");
  });

  it("odrzuca przekroczenie granicy U5 — stosowanie prawa do sprawy pytajacego", () => {
    const n = sprawdzZdanie(
      "W Pana sprawie roszczenie przedawniło się po 2 latach wedle art. 646 Kodeksu cywilnego.",
      PRZYPIS_KC646, r, true,
    );
    expect(n.map((x) => x.kod)).toContain("przekroczona_granica_u5");
  });

  it("rozpoznaje nazwe aktu mimo odmiany", () => {
    for (const forma of ["Kodeksu cywilnego", "Kodeks cywilny", "Kodeksie cywilnym"]) {
      const n = sprawdzZdanie(
        `Roszczenie przedawnia się po 2 latach na podstawie art. 646 ${forma} od oddania dzieła.`,
        PRZYPIS_KC646, r, true,
      );
      expect(n, forma).toEqual([]);
    }
  });
});

describe("rejestr rosnie o trafienia wlasne engine", () => {
  it("przyjmuje przepis i orzeczenie zwrocone przez narzedzie engine", () => {
    const r = rejestrProbny();
    const { dodane } = dopiszTrafieniaEngine(r, {
      przepisy: [{ akt: "Kodeks cywilny", jednostka: "art. 627", cytat: "art. 627 Kodeksu cywilnego", fragment: "x".repeat(120) }],
      orzeczenia: [{ sygnatura: "I ACa 1426/12", teza: "y".repeat(200) }],
    });
    expect(dodane).toBe(2);
    const n = sprawdzZdanie(
      "Umowa o dzieło jest zdefiniowana w art. 627 Kodeksu cywilnego, a termin wynosi 2 lata.",
      [], r, false,
    );
    expect(n).toEqual([]);
    const m = sprawdzZdanie(
      "Tak przyjął Sąd Apelacyjny w wyroku I ACa 1426/12, wskazując termin 2 lat.",
      [], r, false,
    );
    expect(m).toEqual([]);
  });

  it("NIE przyjmuje sygnatury, ktorej nie oddala ani baza, ani narzedzie engine", () => {
    const r = rejestrProbny();
    dopiszTrafieniaEngine(r, { przepisy: [], orzeczenia: [{ sygnatura: "I ACa 1426/12" }] });
    const n = sprawdzZdanie(
      "Sąd Najwyższy w wyroku V CSK 111/20 przyjął odmiennie, wskazując termin 3 lat.",
      [], r, false,
    );
    expect(n.map((x) => x.kod)).toContain("sygnatura_spoza_zbioru");
  });

  it("nie duplikuje pozycji juz obecnej w rejestrze", () => {
    const r = rejestrProbny();
    const { dodane } = dopiszTrafieniaEngine(r, {
      przepisy: [], orzeczenia: [{ sygnatura: "iii csk 357/06 " }],
    });
    expect(dodane).toBe(0);
  });
});

describe("schemat wyjscia — objetosc wymuszona struktura", () => {
  const zdania = [
    { zdanie: "Roszczenia z umowy o dzieło przedawniają się z upływem lat dwóch od dnia oddania dzieła.", kotwica: "art. 646 Kodeksu cywilnego" },
    { zdanie: "Ogólny termin z art. 118 Kodeksu cywilnego wynoszący 6 lat nie ma tu zastosowania.", kotwica: "art. 118 Kodeksu cywilnego" },
    { zdanie: "Jeżeli dzieło nie zostało oddane, 2-letni termin biegnie od dnia, w którym miało być oddane.", kotwica: "art. 646 Kodeksu cywilnego" },
    { zdanie: "Sąd Najwyższy w wyroku III CSK 357/06 wiąże 2-letni termin ze wszystkimi roszczeniami z umowy o dzieło.", kotwica: "III CSK 357/06" },
  ];

  it("sklada szesc sekcji i przechodzi kontrole U2", () => {
    const r = rejestrProbny();
    const { analiza, rejestr_przypisow } = zlozAnalize(zdania, r, {
      budzetNiepelny: false, brakiRepozytoriow: [], kierunek: null,
    });
    expect(analiza.orzecznictwo.zdanie).toContain("III CSK 357/06");
    expect(analiza.warunek.zdanie).toContain("Jeżeli");
    expect(rejestr_przypisow.length).toBeGreaterThanOrEqual(2);
    const w = sprawdzAnalize(analiza, r, false);
    expect(w.naruszenia).toEqual([]);
    expect(w.przeszla).toBe(true);
  });

  it("material bez orzeczen: sekcja orzecznictwa mowi o braku bez sygnatury i omowienie przechodzi kontrole", () => {
    const r = rejestrProbny();
    r.delete("orzeczenie:2530071");
    const { analiza } = zlozAnalize(zdania.slice(0, 3), r, { budzetNiepelny: false, brakiRepozytoriow: [], kierunek: null });
    expect(analiza.orzecznictwo.stanowisko).toBe("brak");
    expect(analiza.orzecznictwo.zdanie).toBe(ZDANIE_BRAK_ORZECZEN);
    expect(sprawdzAnalize(analiza, r, false).naruszenia).toEqual([]);
  });

  it("stanowisko „brak” nie przechodzi, gdy w rejestrze sa orzeczenia", () => {
    const r = rejestrProbny();
    const { analiza } = zlozAnalize(zdania.slice(0, 3), r, { budzetNiepelny: false, brakiRepozytoriow: [], kierunek: null });
    expect(sprawdzAnalize(analiza, r, false).naruszenia.map((x) => x.kod)).toContain("brak_przypisu");
  });

  it("odrzuca material niepelny nieoznaczony w sekcji luka", () => {
    const r = rejestrProbny();
    const { analiza } = zlozAnalize(zdania, r, {
      budzetNiepelny: false, brakiRepozytoriow: [], kierunek: null,
    });
    const w = sprawdzAnalize(analiza as Analiza, r, true);
    expect(w.naruszenia.map((x) => x.kod)).toContain("budzet_nieoznaczony");
  });

  it("rozbieznosc nazwana w omowieniu z dwoma orzeczeniami sklada dwa stanowiska i przechodzi kontrole", () => {
    const r = rejestrProbny();
    r.set("orzeczenie:7001", {
      identyfikator: "orzeczenie:7001", repozytorium: "orzecznictwo",
      etykieta: "I ACa 1426/12", sygnatura: "I ACA 1426/12", znakow: 500, zrodlo: "okno",
    });
    const rozbiezne = [
      zdania[0], zdania[1], zdania[2],
      { zdanie: "Orzecznictwo w tej kwestii jest rozbieżne: Sąd Najwyższy w wyroku III CSK 357/06 stosuje 2-letni termin do wszystkich roszczeń.", kotwica: "III CSK 357/06" },
      { zdanie: "Sąd Apelacyjny w wyroku I ACa 1426/12 przyjął odmiennie termin 6 lat dla roszczeń odszkodowawczych.", kotwica: "I ACa 1426/12" },
    ];
    const { analiza } = zlozAnalize(rozbiezne, r, { budzetNiepelny: false, brakiRepozytoriow: [], kierunek: null });
    expect(analiza.orzecznictwo.stanowisko).toBe("rozbiezne");
    expect(analiza.orzecznictwo.stanowiska?.map((x) => x.przypisy[0].trafienie)).toEqual(["orzeczenie:2530071", "orzeczenie:7001"]);
    const w = sprawdzAnalize(analiza, r, false);
    expect(w.naruszenia).toEqual([]);
  });

  it("odrzuca rozbieznosc orzecznictwa podana bez dwoch stanowisk", () => {
    const r = rejestrProbny();
    const { analiza } = zlozAnalize(zdania, r, {
      budzetNiepelny: false, brakiRepozytoriow: [], kierunek: null,
    });
    analiza.orzecznictwo.stanowisko = "rozbiezne";
    const w = sprawdzAnalize(analiza, r, false);
    expect(w.naruszenia.map((x) => x.kod)).toContain("usrednienie_rozbieznosci");
  });
});
