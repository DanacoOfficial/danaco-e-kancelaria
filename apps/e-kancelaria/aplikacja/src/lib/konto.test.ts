// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import { czytelnyRozmiar, mozeTrafiacDoAnalizy, planBlokujacyZakup, procentPrzestrzeni, type StanKonta } from "./konto";
import { opisCenyNetto, okresPlatnosci } from "./produkty";
import { dokumentLexPdf, nazwaPlikuLex, tekstNotatki, type DokumentLex } from "./zapis-lex";

const MB = 1024 * 1024;

describe("panel konta: rozmiary, przestrzeń i ceny planów", () => {
  it("rozmiar jak w panelu: KB, MB z przecinkiem, GB", () => {
    expect(czytelnyRozmiar(0)).toBe("0 KB");
    expect(czytelnyRozmiar(300)).toBe("1 KB");
    expect(czytelnyRozmiar(512 * 1024)).toBe("512 KB");
    expect(czytelnyRozmiar(20 * MB)).toBe("20 MB");
    expect(czytelnyRozmiar(1.5 * MB)).toBe("1,5 MB");
    expect(czytelnyRozmiar(1024 * MB)).toBe("1 GB");
  });

  it("procent zajętej przestrzeni ograniczony do 100", () => {
    expect(procentPrzestrzeni(5 * MB, 20 * MB)).toBe(25);
    expect(procentPrzestrzeni(30 * MB, 20 * MB)).toBe(100);
  });

  it("do analizy trafiają tylko dokumenty akceptowane przez kreator (bez TXT) do 20 MB", () => {
    expect(mozeTrafiacDoAnalizy({ typ: "application/pdf", rozmiar: MB })).toBe(true);
    expect(mozeTrafiacDoAnalizy({ typ: "text/plain; charset=utf-8", rozmiar: 100 })).toBe(false);
    expect(mozeTrafiacDoAnalizy({ typ: "image/png", rozmiar: 21 * MB })).toBe(false);
  });

  it("cena planu i kredytów na stronie: wyłącznie netto, z okresem przy abonamencie", () => {
    const zwykle = (t: string) => t.replace(/\u00a0/g, " ");
    expect(zwykle(opisCenyNetto(4_800, "eur", 12))).toBe("48 € netto / rok");
    expect(zwykle(opisCenyNetto(1_200, "eur", 1))).toBe("12 € netto / miesiąc");
    expect(zwykle(opisCenyNetto(600, "eur", null))).toBe("6 € netto");
    expect(okresPlatnosci(null)).toBe("miesiąc");
  });
});

describe("zapis treści z bazy LEX w przestrzeni konta", () => {
  const dokument: DokumentLex = {
    tytul: "Art. 415 KC",
    metryka: "Kodeks cywilny · Dz.U. 1964 nr 16 poz. 93",
    sekcje: [{ tekst: "Kto z winy swej wyrządził drugiemu szkodę, obowiązany jest do jej naprawienia." }],
    zrodlo: { rodzaj: "przepis", akt: "KC", numer: "415" },
  };

  it("notatka: metryka, treść w całości i źródło", () => {
    expect(tekstNotatki(dokument)).toBe(
      "Kodeks cywilny · Dz.U. 1964 nr 16 poz. 93\n\nKto z winy swej wyrządził drugiemu szkodę, obowiązany jest do jej naprawienia.\n\nŹródło: Baza prawa Danaco LEX.",
    );
  });

  it("nazwa pliku PDF bez polskich znaków i odstępów", () => {
    expect(nazwaPlikuLex({ ...dokument, tytul: "Art. 415 § 1 Kodeksu cywilnego — Łódź" })).toBe("art_415_1_kodeksu_cywilnego_lodz.pdf");
  });

  it("PDF z polskimi znakami powstaje (czcionki z repozytorium)", async () => {
    const plik = await dokumentLexPdf(dokument);
    expect(new TextDecoder().decode(plik.slice(0, 5))).toBe("%PDF-");
  });
});

describe("planBlokujacyZakup", () => {
  const ab = (status: string, dostep: boolean) => ({ plan: { abonament: {
    produktId: "konto-premium", nazwa: "Premium", status, dostep, oplaconyDo: null, rezygnacjaAt: null, okresMiesiecy: 1,
  } } }) as unknown as Pick<StanKonta, "plan">;

  it("plan wstrzymany bez dostępu blokuje zakup (Worker odpowiada 409), więc panel nie pokazuje przycisku zakupu", () => {
    expect(planBlokujacyZakup(ab("wstrzymany", false))?.nazwa).toBe("Premium");
    expect(planBlokujacyZakup(ab("zalegly", false))).not.toBeNull();
  });

  it("plan z dostępem, zakończony albo brak planu nie jest blokadą zakupu", () => {
    expect(planBlokujacyZakup(ab("aktywny", true))).toBeNull();
    expect(planBlokujacyZakup(ab("zakonczony", false))).toBeNull();
    expect(planBlokujacyZakup({ plan: { abonament: null } } as unknown as Pick<StanKonta, "plan">)).toBeNull();
  });
});
