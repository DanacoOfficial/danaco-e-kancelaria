// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, expect, it } from "vitest";
import * as szablony from "../src/lib/email-templates";

const ZLOSLIWY = '"><img src=x onerror=alert(1)>@example.com';
const LINK = "https://e-kancelaria.app/wynik/abc?x=1&token=t0ken";

const wszystkie: Array<[string, { subject: string; html: string }]> = [
  ["templateWynikGotowy", szablony.templateWynikGotowy(ZLOSLIWY, LINK, LINK, { raport: LINK, pismo: LINK })],
  ["templateAnalizaNieudana", szablony.templateAnalizaNieudana(ZLOSLIWY, "ABC12345")],
  ["templateZmianaEmail", szablony.templateZmianaEmail(ZLOSLIWY, LINK)],
  ["templateLoginLink", szablony.templateLoginLink(ZLOSLIWY, LINK)],
  ["templateSignupVerify", szablony.templateSignupVerify(ZLOSLIWY, LINK)],
  ["templateAbandonmentRecovery", szablony.templateAbandonmentRecovery(ZLOSLIWY, LINK, "windykacja", LINK)],
  ["templateNewsletterWelcome", szablony.templateNewsletterWelcome(ZLOSLIWY, LINK)],
  ["templateKonsultacjaKlient", szablony.templateKonsultacjaKlient(ZLOSLIWY, LINK)],
  ["templateKonsultacjaTermin", szablony.templateKonsultacjaTermin(ZLOSLIWY, "2026-11-01T10:00:00Z", "telefon", "")],
  ["templatePotwierdzenieZamowienia", szablony.templatePotwierdzenieZamowienia(ZLOSLIWY, {
    sprawaId: "abc", plan: "pro", kwotaGr: 39900, zgodyAt: 1, wersjaDokumentow: "regulamin:2026-10-07", linkWyniku: LINK,
  })],
];

describe("Szablony poczty (ZAKUP-POCZTA-15)", () => {
  it.each(wszystkie)("%s: adres od klienta jest zabezpieczony przed HTML", (_nazwa, { html }) => {
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("odsyłacze z parametrami mają znak & zapisany jako encję w atrybutach", () => {
    const { html } = szablony.templateLoginLink("klient@example.com", LINK);
    expect(html).toContain('href="https://e-kancelaria.app/wynik/abc?x=1&amp;token=t0ken"');
    expect(html).not.toContain('href="https://e-kancelaria.app/wynik/abc?x=1&token');
  });

  it("żaden szablon nie obiecuje programu lojalnościowego ani darmowego Demo (oba wycofane)", () => {
    for (const [nazwa, { subject, html }] of wszystkie) {
      expect(`${subject} ${html}`.toLowerCase(), nazwa).not.toMatch(/lojalno|darmow\w+ (analiz|demo)|\bdemo\b/);
    }
  });

  it("szablon Demo nie jest już eksportowany", () => {
    expect(Object.keys(szablony)).not.toContain("templateDemoVerify");
  });

  it("wiadomość po zakupie nie mówi o pismach w innym formacie niż PDF", () => {
    const { html } = szablony.templateSignupVerify("klient@example.com", LINK);
    expect(html).toContain("PDF");
    expect(html.toLowerCase()).not.toContain("docx");
  });
});
