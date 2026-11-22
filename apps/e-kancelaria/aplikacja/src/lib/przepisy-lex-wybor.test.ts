// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import {
  czyTezaUszkodzona,
  fragmentTezy,
  maWyrazPodejrzany,
  ocenKandydatow,
  podzielNaZdania,
  policzWyrazy,
  wspolneRdzenie,
  wybierzOrzeczenia,
  wzorArtykulu,
  type KandydatOrzeczenia,
} from "./przepisy-lex-wybor";

const kandydat = (sygnatura: string, teza: string, nadpisz: Partial<KandydatOrzeczenia> = {}): KandydatOrzeczenia => ({
  id: Number(sygnatura.replace(/\D/g, "")),
  sygnatura,
  sad: "Sąd Najwyższy",
  sadTyp: "SN",
  rodzaj: "wyrok",
  data: "2024-05-16",
  dataPewna: true,
  stanTezy: "z-teza",
  tezy: [teza],
  ...nadpisz,
});

describe("podział na zdania", () => {
  it("nie rozcina po skrótach art., ust. i oznaczeniach kodeksów przed małą literą", () => {
    const z = podzielNaZdania("Przepis art. 415 k.c. w związku z art. 5 ust. 1 pkt 4 ustawy stanowi podstawę odpowiedzialności. Drugie zdanie jest dłuższe.");
    expect(z).toHaveLength(2);
    expect(z[0]).toMatch(/odpowiedzialności\.$/);
  });
});

describe("fragment tezy", () => {
  it("bierze jedno zdanie, a przy krótkim dodaje drugie", () => {
    const f = fragmentTezy("Odpowiedzialność z art. 415 k.c. wymaga winy sprawcy. Winę ocenia sąd na podstawie całokształtu okoliczności sprawy.");
    expect(f).toBe("Odpowiedzialność z art. 415 k.c. wymaga winy sprawcy. Winę ocenia sąd na podstawie całokształtu okoliczności sprawy.");
  });

  it("odrzuca sentencje, tezy zależne od kontekstu, znaczniki składu i cytaty z Dz.U.", () => {
    expect(fragmentTezy("Oddala apelację powoda i zasądza od niego koszty procesu na rzecz strony pozwanej w całości.")).toBeNull();
    expect(fragmentTezy("Takie działanie pozwanego nie stanowi nadużycia prawa w rozumieniu art. 5 k.c. w okolicznościach sprawy.")).toBeNull();
    expect(fragmentTezy("TEZA | Zasady współżycia społecznego stanowią klauzulę generalną w rozumieniu prawa cywilnego.")).toBeNull();
    expect(fragmentTezy("Ustawa z dnia 27 kwietnia 2001 r. (Dz.U. z 2020 r. poz. 1219) nie ma zastosowania do roszczeń tego rodzaju.")).toBeNull();
  });

  it("naprawia spację po interpunkcji, ale nie zmienia wyrazów", () => {
    const f = fragmentTezy("Art. 6 k.c. wyznacza reguły dowodzenia w prawie materialnym.Zasady te dotyczą konsekwencji nieudowodnienia faktów przez stronę.");
    expect(f).toContain("materialnym. Zasady");
  });

  it("wykrywa wyrazy sklejone i rozcięte w źródle na podstawie częstości w zbiorze tez", () => {
    const czestosc = policzWyrazy([
      "lecz również sąd uwzględnia także zasady współżycia społecznego ".repeat(10),
      "naruszenie przepisu następuje wtedy gdy sąd błędnie ".repeat(10),
      "leczrównież narus zenie",
    ]);
    expect(maWyrazPodejrzany("leczrównież uwzględnia", czestosc)).toBe(true);
    expect(maWyrazPodejrzany("narus zenie przepisu", czestosc)).toBe(true);
    expect(maWyrazPodejrzany("sąd uwzględnia zasady współżycia społecznego", czestosc)).toBe(false);
  });

  it("czyTezaUszkodzona zna nagłówki wielkimi literami i lowerUpper w środku wyrazu", () => {
    expect(czyTezaUszkodzona("WZORCOWE UZASADNIENIE: roszczenie przedawnia się")).toBe(true);
    expect(czyTezaUszkodzona("aktualnaKwalifikacji dokonuje się z pozycji ofiary")).toBe(true);
    expect(czyTezaUszkodzona("Zwykła teza o odpowiedzialności odszkodowawczej.")).toBe(false);
  });
});

describe("wzór wzmianki o artykule", () => {
  it("rozpoznaje zapisy z paragrafem, indeksem górnym i literą", () => {
    expect(wzorArtykulu("kodeks-cywilny", "415")?.test("na podstawie art. 415 k.c. sąd")).toBe(true);
    expect(wzorArtykulu("kodeks-cywilny", "415")?.test("na podstawie art. 4151 k.c.")).toBe(false);
    expect(wzorArtykulu("kodeks-postepowania-cywilnego", "480^2")?.test("art. 480² k.p.c. stanowi")).toBe(true);
    expect(wzorArtykulu("kodeks-pracy", "183a")?.test("zgodnie z art. 183a k.p.")).toBe(true);
    expect(wzorArtykulu("kodeks-karny", "148")?.test("art. 148 § 1 k.k. wymaga zamiaru")).toBe(true);
    expect(wzorArtykulu("kodeks-cywilny", "6")?.test("art. 6 k.c. w związku z art. 232 zdanie pierwsze k.p.c.")).toBe(true);
  });
});

describe("zgodność tematyczna z brzmieniem przepisu", () => {
  it("liczy wspólne rdzenie treści", () => {
    const przepis = "Art. 65. Oświadczenie woli należy tak tłumaczyć, jak tego wymagają okoliczności, w których złożone zostało.";
    expect(wspolneRdzenie("Wykładnia oświadczeń woli powinna uwzględniać okoliczności, w których zostały złożone.", przepis)).toBeGreaterThanOrEqual(3);
    expect(wspolneRdzenie("Pracodawca nie może wydatkować środków funduszu socjalnego niezgodnie z regulaminem.", przepis)).toBeLessThan(3);
  });
});

describe("wybór orzeczeń", () => {
  const opcje = { slugAktu: "kodeks-cywilny", numerKanon: "415" };

  it("bierze wyłącznie SN i sądy apelacyjne oraz wymaga wzmianki o przepisie, jeśli orzeczenie nie jest wiodące", () => {
    const wynik = wybierzOrzeczenia(
      [
        kandydat("II CSKP 1/23", "Odpowiedzialność z art. 415 k.c. wymaga wykazania winy sprawcy oraz szkody."),
        kandydat("I C 2/23", "Odpowiedzialność z art. 415 k.c. wymaga wykazania winy sprawcy oraz szkody.", { sadTyp: "SO" }),
        kandydat("III CZP 3/23", "Odpowiedzialność odszkodowawcza wymaga wykazania winy sprawcy oraz szkody powstałej w majątku."),
      ],
      opcje,
    );
    expect(wynik.map((w) => w.kandydat.sygnatura)).toEqual(["II CSKP 1/23"]);
  });

  it("wiodące orzeczenie linii wchodzi mimo braku wzmianki, o ile zgadza się tematycznie", () => {
    const wynik = wybierzOrzeczenia(
      [kandydat("V CSK 266/06", "Opiekun, który wyrządził drugiemu szkodę przez podopiecznego, jest obowiązany do jej naprawienia, gdy nie dołożył staranności.", { liniaOrzeczen: 443 })],
      { ...opcje, tekstPrzepisu: "Art. 415. Kto z winy swej wyrządził drugiemu szkodę, obowiązany jest do jej naprawienia." },
    );
    expect(wynik).toHaveLength(1);
    expect(wynik[0].wiodace).toBe(true);
  });

  it("ręczna lista kończy wybór na wskazanych sygnaturach, a pusta lista daje brak orzeczeń", () => {
    const pula = [
      kandydat("II CSKP 1/23", "Odpowiedzialność z art. 415 k.c. wymaga wykazania winy sprawcy oraz szkody."),
      kandydat("II CSKP 9/23", "Zgodnie z art. 415 k.c. odpowiedzialność deliktowa wymaga związku przyczynowego."),
    ];
    expect(wybierzOrzeczenia(pula, { ...opcje, wybierz: ["II CSKP 9/23"] }).map((w) => w.kandydat.sygnatura)).toEqual(["II CSKP 9/23"]);
    expect(wybierzOrzeczenia(pula, { ...opcje, wybierz: [] })).toEqual([]);
  });

  it("pomija duplikaty tezy i orzeczenia bez tezy", () => {
    const teza = "Odpowiedzialność z art. 415 k.c. wymaga wykazania winy sprawcy oraz szkody.";
    const oceny = ocenKandydatow(
      [kandydat("II CSKP 1/23", teza), kandydat("III CSKP 2/23", teza), kandydat("IV CSKP 3/23", "", { stanTezy: "bez-tezy", tezy: [] })],
      opcje,
    );
    expect(oceny).toHaveLength(1);
  });
});
