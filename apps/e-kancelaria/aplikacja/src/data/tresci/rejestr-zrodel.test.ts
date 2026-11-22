// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { PORADY } from "@/data/porady";
import { PORADNIKI_Z_REJESTRU } from "./poradniki";
import { PORADNIK_KATEGORII, SPRAWY_Z_PISMAMI, WZORY, WZORY_KATEGORII, wzorPoSlugu } from "./index";
import { USTALENIA_REDAKCYJNE, ZRODLA } from "./zrodla";
import type { WzorPisma } from "./typy";

// R11 (§ 3 pkt 4): każdy przepis, termin, opłata i wymóg formalny w poradnikach i wzorach ma źródło w bazie danaco-lex
// (rejestr `zrodla.ts`: identyfikator bazy, początek obowiązywania, data odczytu). Test pilnuje spójności rejestru z treścią.

const ART = /art\.\s*(\d+[⁰¹²³⁴⁵⁶⁷⁸⁹]*)/g;
const KWOTA = /\d[\d\s]*\s?(zł|złotych)/;
const TERMIN = /tydzie[nń]|tygodni|tygodnia|miesi[ąa]c|miesięcy|miesięcz|\blat\b|\bdni\b|\bdzień\b/i;

interface Fragment { gdzie: string; tekst: string; zrodla: string[] | undefined }

function fragmenty(w: WzorPisma): Fragment[] {
  return [
    ...w.karta.map((k) => ({ gdzie: `karta: ${k.etykieta}`, tekst: k.wartosc, zrodla: k.zrodla })),
    ...w.kroki.map((k) => ({ gdzie: `krok: ${k.tytul}`, tekst: `${k.tytul} ${k.opis}`, zrodla: k.zrodla })),
    ...w.pola.map((p) => ({ gdzie: `pole ${p.n}`, tekst: p.objasnienie, zrodla: p.zrodla })),
    ...w.bledy.map((b) => ({ gdzie: `błąd: ${b.tekst.slice(0, 30)}`, tekst: b.tekst, zrodla: b.zrodla })),
    ...w.coDalej.map((c) => ({ gdzie: `dalej: ${c.tekst.slice(0, 30)}`, tekst: c.tekst, zrodla: c.zrodla })),
    ...w.faq.map((f) => ({ gdzie: `faq: ${f.q}`, tekst: `${f.q} ${f.a}`, zrodla: f.zrodla })),
  ];
}

describe("rejestr źródeł prawnych (baza danaco-lex)", () => {
  it("każde źródło ma identyfikator bazy, datę obowiązywania i datę odczytu nie wcześniejszą niż początek obowiązywania", () => {
    for (const [id, z] of Object.entries(ZRODLA)) {
      expect(z.idLex, id).toMatch(/^\[DanacoLex nr \d{10}\]$/);
      expect(z.obowiazujeOd, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(z.sprawdzono, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(z.sprawdzono >= z.obowiazujeOd, id).toBe(true);
      expect(z.potwierdza.length, id).toBeGreaterThan(10);
    }
  });

  it("identyfikatory bazy się nie powtarzają", () => {
    const idy = Object.values(ZRODLA).map((z) => z.idLex);
    expect(new Set(idy).size).toBe(idy.length);
  });
});

describe.each(WZORY.map((w) => [w.slug, w] as const))("wzór %s", (_, w) => {
  it("wszystkie wskazane źródła istnieją w rejestrze i należą do źródeł strony", () => {
    for (const id of w.zrodla) expect(ZRODLA[id], id).toBeDefined();
    for (const f of fragmenty(w)) {
      for (const id of f.zrodla ?? []) {
        expect(ZRODLA[id], `${f.gdzie}: ${id}`).toBeDefined();
        expect(w.zrodla, `${f.gdzie}: ${id}`).toContain(id);
      }
    }
  });

  it("każdy „art. N” w treści ma źródło w tym samym fragmencie", () => {
    for (const f of fragmenty(w)) {
      const numery = new Set((f.zrodla ?? []).map((id) => ZRODLA[id]?.numer));
      for (const m of f.tekst.matchAll(ART)) expect(numery.has(m[1]), `${f.gdzie}: art. ${m[1]}`).toBe(true);
    }
  });

  it("kwota opłaty i termin w treści mają źródło", () => {
    for (const f of fragmenty(w)) {
      if (KWOTA.test(f.tekst) || TERMIN.test(f.tekst)) {
        // Wyjątki redakcyjne: dane z pouczenia i instrukcje bez twierdzenia prawnego nie wymagają źródła.
        if (/^krok: (Przeczytaj wezwanie|Wyślij tak)/.test(f.gdzie)) continue;
        expect((f.zrodla ?? []).length, `${f.gdzie}: ${f.tekst.slice(0, 60)}`).toBeGreaterThan(0);
      }
    }
  });

  it("wzór ma wszystkie pola opisane i żadnego pola bez objaśnienia", () => {
    const wTekscie = new Set([...w.wzor.map((x) => x.tekst).join("\n").matchAll(/\{(\d+)\|/g)].map((m) => Number(m[1])));
    for (const p of w.pola) expect(wTekscie.has(p.n), `pole ${p.n} bez miejsca we wzorze`).toBe(true);
    expect(w.fragment).toBeLessThanOrEqual(w.wzor.length);
  });

  it("brak cen produktów wpisanych literalnie (R2) i obietnic czasu spoza hasła (R9)", () => {
    const calosc = JSON.stringify(w);
    expect(calosc).not.toMatch(/\b149\b|\b399\b/);
    expect(calosc).not.toMatch(/15 minut|15 min\b/);
  });

  it("strona ma kroki, błędy, dalsze kroki i pytania, a jej poradniki istnieją", () => {
    expect(w.kroki.length).toBeGreaterThanOrEqual(5);
    expect(w.bledy.length).toBeGreaterThanOrEqual(3);
    expect(w.faq.length).toBeGreaterThanOrEqual(3);
    expect(w.title.length).toBeLessThanOrEqual(70);
    expect(w.meta.length).toBeGreaterThanOrEqual(100);
    expect(w.meta.length).toBeLessThanOrEqual(175);
    const slugi = new Set([...PORADY.map((p) => p.slug), ...PORADNIKI_Z_REJESTRU.map((p) => p.slug)]);
    for (const s of w.poradniki) expect(slugi.has(s), s).toBe(true);
  });
});

describe("poradniki z rejestru", () => {
  it.each(PORADNIKI_Z_REJESTRU.map((p) => [p.slug, p] as const))("%s: źródła sekcji i FAQ istnieją, „art. N” ma źródło", (_, p) => {
    expect(PORADY.some((x) => x.slug === p.slug)).toBe(true);
    const elementy = [
      { gdzie: "krótka odpowiedź", tekst: p.krotkaOdpowiedz.tekst, zrodla: p.krotkaOdpowiedz.zrodla },
      ...p.sekcje.map((s) => ({ gdzie: s.id, tekst: `${s.naglowek} ${s.akapity.join(" ")} ${(s.punkty ?? []).join(" ")}`, zrodla: s.zrodla })),
      ...p.faq.map((f) => ({ gdzie: `faq: ${f.q}`, tekst: `${f.q} ${f.a}`, zrodla: f.zrodla })),
    ];
    for (const e of elementy) {
      expect(e.zrodla.length, e.gdzie).toBeGreaterThan(0);
      for (const id of e.zrodla) expect(ZRODLA[id], `${e.gdzie}: ${id}`).toBeDefined();
      const numery = new Set(e.zrodla.map((id) => ZRODLA[id].numer));
      for (const m of e.tekst.matchAll(ART)) expect(numery.has(m[1]), `${e.gdzie}: art. ${m[1]}`).toBe(true);
    }
    expect(JSON.stringify(p)).not.toMatch(/\b149\b|\b399\b|15 minut/);
  });
});

describe("powiązania poradników i wzorów", () => {
  it("sprawy wskazują istniejące wzory i istniejące poradniki", () => {
    const slugi = new Set([...PORADY.map((p) => p.slug), ...PORADNIKI_Z_REJESTRU.map((p) => p.slug)]);
    for (const s of SPRAWY_Z_PISMAMI) {
      expect(slugi.has(s.slug), s.slug).toBe(true);
      expect(s.pisma.length).toBeGreaterThan(0);
      for (const p of s.pisma) expect(wzorPoSlugu(p), p).toBeDefined();
    }
  });

  it("kategorie stron miejskich wskazują istniejące poradniki i wzory", () => {
    for (const [kategoria, slug] of Object.entries(PORADNIK_KATEGORII)) {
      expect(PORADY.some((p) => p.slug === slug), `${kategoria}: ${slug}`).toBe(true);
    }
    for (const l of Object.values(WZORY_KATEGORII)) for (const p of l) expect(wzorPoSlugu(p), p).toBeDefined();
  });

  it("slugi wzorów są unikalne, małymi literami i bez polskich znaków", () => {
    const slugi = WZORY.map((w) => w.slug);
    expect(new Set(slugi).size).toBe(slugi.length);
    for (const s of slugi) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe("ustalenie redakcyjne właściciela: sprzeciw w EPU bez opłaty (12.10.2026)", () => {
  const sprzeciw = wzorPoSlugu("sprzeciw-od-nakazu-zaplaty")!;
  const zarzuty = wzorPoSlugu("zarzuty-od-nakazu-zaplaty")!;
  const tekst = (w: WzorPisma) => JSON.stringify(w);

  it("jest oznaczone w rejestrze jako ustalenie właściciela, nie jako źródło z bazy", () => {
    expect(USTALENIA_REDAKCYJNE.epuSprzeciwBezOplaty.zrodlo).toBe("ustalenie redakcyjne właściciela, 12.10.2026");
  });

  it("wzór sprzeciwu mówi jednoznacznie, że sprzeciw w EPU nie podlega opłacie, a opłata dotyczy pozwu elektronicznego", () => {
    const karta = sprzeciw.karta.find((k) => k.etykieta === "Opłata")!.wartosc;
    expect(karta).toMatch(/elektronicznym postępowaniu upominawczym \(EPU\) nie podlega opłacie/);
    expect(karta).toMatch(/opłatę ponosi się za wniesienie pozwu elektronicznego/);
    expect(sprzeciw.faq.some((f) => /EPU/.test(f.q) && /nie podlega opłacie/.test(f.a))).toBe(true);
  });

  it("nie rozszerza ustalenia na postępowanie tradycyjne ani na zarzuty od nakazu w postępowaniu nakazowym", () => {
    expect(sprzeciw.faq.find((f) => /EPU/.test(f.q))!.a).toMatch(/nie dotyczy sprzeciwu wnoszonego w postępowaniu upominawczym przed sądem w trybie tradycyjnym ani zarzutów/);
    expect(tekst(zarzuty)).not.toMatch(/nie podlega opłacie/);
  });
});
