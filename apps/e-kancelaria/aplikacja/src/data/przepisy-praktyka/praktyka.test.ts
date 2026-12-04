// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { AKTY_PRZEPISOW, numerCzytelny } from "@/data/przepisy";
import { wpisPoSlugu } from "@/data/przepisy";
import { zrodlaArtykulu } from "@/data/przepisy-zrodla";
import { praktykaArtykulu } from "./index";
import { PRAKTYKA_AKTOW } from "./akty";
import { oczyscTekstPrzepisu } from "@/lib/tekst-przepisu";
import { opisArtykulu, policzSlowaTresci, schematFaq, tytulArtykulu, zbudujTrescArtykulu } from "@/lib/przepisy-tresc";

const SZABLON_TYTULU = " | e-kancelaria.app";
const wszystkie = AKTY_PRZEPISOW.flatMap((a) => a.artykuly.map((n) => ({ akt: a, numer: n })));
const norm = (t: string) => t.replace(/\s+/g, " ").trim();
const cyfry = (t: string) => new Set(t.match(/\d+/g) ?? []);

function dane(slug: string, numer: string) {
  const w = wpisPoSlugu(slug)!;
  return {
    skrot: w.skrot,
    numerCzytelny: numerCzytelny(numer, slug),
    nazwaDopelniacz: w.nazwaDopelniacz,
    zrodla: zrodlaArtykulu(slug, numer),
    praktyka: praktykaArtykulu(slug, numer),
  };
}

describe("treść stron artykułów", () => {
  it("każdy artykuł z listy jawnej ma dane z bazy i komentarz praktyczny", () => {
    for (const { akt, numer } of wszystkie) {
      expect(zrodlaArtykulu(akt.slug, numer)?.baza, `${akt.slug}/${numer} bez danych z bazy`).toBeTruthy();
      expect(praktykaArtykulu(akt.slug, numer), `${akt.slug}/${numer} bez komentarza`).toBeTruthy();
    }
  });

  it("kotwice odpowiedzi występują dosłownie w brzmieniu przepisu z bazy", () => {
    const braki: string[] = [];
    for (const { akt, numer } of wszystkie) {
      const tekst = norm(oczyscTekstPrzepisu(zrodlaArtykulu(akt.slug, numer)!.baza!.tekst));
      for (const p of praktykaArtykulu(akt.slug, numer)!.pytania) {
        for (const k of p.kotwice ?? []) if (!tekst.includes(norm(k))) braki.push(`${akt.slug}/${numer}: „${k}”`);
      }
    }
    expect(braki).toEqual([]);
  });

  it("liczby w komentarzu pochodzą z brzmienia przepisu, kotwic lub jawnej listy wyjątków", () => {
    const braki: string[] = [];
    for (const { akt, numer } of wszystkie) {
      const z = zrodlaArtykulu(akt.slug, numer)!;
      const p = praktykaArtykulu(akt.slug, numer)!;
      const dozwolone = new Set<string>([
        ...cyfry(oczyscTekstPrzepisu(z.baza!.tekst)),
        ...cyfry(numer),
        ...(p.liczby ?? []),
        ...p.pytania.flatMap((q) => [...cyfry((q.kotwice ?? []).join(" "))]),
      ]);
      const teksty = [...p.skutek, ...p.pytania.flatMap((q) => [q.q, q.a])].join(" ");
      for (const c of cyfry(teksty)) if (!dozwolone.has(c)) braki.push(`${akt.slug}/${numer}: ${c}`);
    }
    expect(braki).toEqual([]);
  });

  it("trzy pytania autorskie, co najmniej dwa akapity skutku i brak obietnic czasu oraz cen", () => {
    for (const { akt, numer } of wszystkie) {
      const p = praktykaArtykulu(akt.slug, numer)!;
      expect(p.pytania.length, `${akt.slug}/${numer}`).toBe(3);
      expect(p.skutek.length).toBeGreaterThanOrEqual(2);
      const wszystko = [...p.skutek, ...p.pytania.flatMap((q) => [q.q, q.a])].join(" ");
      expect(wszystko).not.toMatch(/15 minut|w ciągu minut|(?<!\p{L})zł(?!\p{L})|cennik|od 149/iu);
    }
  });

  it("tytuł do 60 znaków z dopiskiem szablonu, opis 110–160 znaków, oba unikalne", () => {
    const tytuly = new Set<string>();
    const opisy = new Set<string>();
    const uwagi: string[] = [];
    for (const { akt, numer } of wszystkie) {
      const d = dane(akt.slug, numer);
      const t = tytulArtykulu(d);
      const o = opisArtykulu(d);
      if (t.length + SZABLON_TYTULU.length > 60) uwagi.push(`tytuł ${t.length + SZABLON_TYTULU.length}: ${t}`);
      if (o.length < 110 || o.length > 160) uwagi.push(`opis ${o.length}: ${o}`);
      if (tytuly.has(t)) uwagi.push(`powtórzony tytuł: ${t}`);
      if (opisy.has(o)) uwagi.push(`powtórzony opis: ${o}`);
      tytuly.add(t);
      opisy.add(o);
    }
    expect(uwagi).toEqual([]);
  });

  it("orzeczenia: sygnatura, data, adres w serwisie i sprawdzenie wierności", () => {
    for (const { akt, numer } of wszystkie) {
      const widziane = new Set<string>();
      for (const o of zrodlaArtykulu(akt.slug, numer)!.orzecznictwo) {
        expect(o.zrodlo.sygnatura, `${akt.slug}/${numer}`).toBeTruthy();
        expect(o.zrodlo.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(o.zrodlo.url).toMatch(/^\/orzeczenia\/\d+$/);
        expect(o.tekst.length).toBeGreaterThanOrEqual(70);
        expect(o.tekst).toMatch(/[.!?]["”)]?$/);
        expect(["WIERNY", "WIERNY_PO_ID"]).toContain(o.sprawdzono.wiernosc);
        expect(widziane.has(o.zrodlo.sygnatura!), `duplikat ${o.zrodlo.sygnatura}`).toBe(false);
        widziane.add(o.zrodlo.sygnatura!);
      }
    }
  });

  it("schemat FAQPage opisuje wyłącznie pytania widoczne na stronie", () => {
    for (const { akt, numer } of wszystkie) {
      const t = zbudujTrescArtykulu(dane(akt.slug, numer));
      const schemat = schematFaq(t.pytania);
      expect(schemat.mainEntity.map((m) => m.name)).toEqual(t.pytania.map((p) => p.q));
      expect(schemat.mainEntity.map((m) => m.acceptedAnswer.text)).toEqual(t.pytania.map((p) => p.a));
      expect(t.pytania.length).toBeGreaterThanOrEqual(3);
      expect(t.pytania.length).toBeLessThanOrEqual(4);
    }
  });

  it("treść wygenerowana ma mediane powyżej 450 słów i nie schodzi poniżej 350", () => {
    const slowa = wszystkie.map(({ akt, numer }) => policzSlowaTresci(zbudujTrescArtykulu(dane(akt.slug, numer)))).sort((a, b) => a - b);
    const mediana = slowa[Math.floor(slowa.length / 2)];
    expect(mediana).toBeGreaterThan(450);
    expect(slowa[0]).toBeGreaterThanOrEqual(350);
  });

  it("każdy kodeks z listy jawnej ma komentarz do całego aktu", () => {
    for (const a of AKTY_PRZEPISOW) {
      expect(PRAKTYKA_AKTOW[a.slug]?.jakCzytac.length).toBeGreaterThanOrEqual(2);
      expect(PRAKTYKA_AKTOW[a.slug]?.pytania.length).toBeGreaterThanOrEqual(2);
    }
  });
});
