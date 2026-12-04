// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const KOD = readFileSync(join(__dirname, "..", "..", "public", "_o.js"), "utf8");

interface Opcje {
  ciastka?: string;
  sciezka?: string;
  szukaj?: string;
  odsylacz?: string;
  gpc?: boolean;
  dnt?: string;
  szerokosc?: number;
}

/** Mock przeglądarki: wykonuje public/_o.js i zbiera wysłane pomiary oraz zarejestrowane zdarzenia. */
function uruchom(opcje: Opcje = {}) {
  const wyslane: Array<{ adres: string; tresc: string }> = [];
  const zaplanowane: Array<() => void> = [];
  const nasluch: Record<string, Array<() => void>> = {};
  let teraz = 1_000_000;
  const lokalizacja = { pathname: opcje.sciezka ?? "/cennik", search: opcje.szukaj ?? "", hostname: "e-kancelaria.app" };
  const dokument = {
    cookie: opcje.ciastka ?? "cookie_consent=all",
    visibilityState: "visible",
    referrer: opcje.odsylacz ?? "",
    documentElement: { scrollHeight: 2000, scrollTop: 0 },
    addEventListener: (nazwa: string, fn: () => void) => { (nasluch[`d:${nazwa}`] ||= []).push(fn); },
  };
  const historia = {
    pushState(_stan: unknown, _tytul: string, adres: string) { lokalizacja.pathname = adres.split("?")[0]; },
    replaceState(_stan: unknown, _tytul: string, adres: string) { lokalizacja.pathname = adres.split("?")[0]; },
  };
  const okno: Record<string, unknown> = {
    innerWidth: opcje.szerokosc ?? 390,
    innerHeight: 800,
    pageYOffset: 0,
    navigator: {
      globalPrivacyControl: opcje.gpc ? true : undefined,
      doNotTrack: opcje.dnt,
      sendBeacon: (adres: string, blob: { text: string }) => { wyslane.push({ adres, tresc: blob.text }); return true; },
    },
    addEventListener: (nazwa: string, fn: () => void) => { (nasluch[`w:${nazwa}`] ||= []).push(fn); },
  };
  const sandbox: Record<string, unknown> = {
    window: okno, document: dokument, location: lokalizacja, history: historia,
    navigator: okno.navigator, URL, URLSearchParams, JSON, Math, Date: { now: () => teraz },
    Blob: class { text: string; constructor(czesci: string[]) { this.text = czesci.join(""); } },
    fetch: () => Promise.reject(new Error("bez sieci")),
    setTimeout: (fn: () => void) => { zaplanowane.push(fn); return 0; },
  };
  okno.document = dokument; okno.location = lokalizacja; okno.history = historia;
  vm.runInNewContext(KOD, sandbox);
  const uruchomZdarzenie = (klucz: string) => (nasluch[klucz] || []).forEach((fn) => fn());
  return {
    wyslane, dokument, lokalizacja, historia, okno,
    uplyw: (ms: number) => { teraz += ms; zaplanowane.splice(0).forEach((fn) => fn()); },
    ukryj: () => { dokument.visibilityState = "hidden"; uruchomZdarzenie("d:visibilitychange"); },
    pokaz: () => { dokument.visibilityState = "visible"; uruchomZdarzenie("d:visibilitychange"); },
    opuscStrone: () => uruchomZdarzenie("w:pagehide"),
    przewin: (px: number) => { okno.pageYOffset = px; uruchomZdarzenie("w:scroll"); },
    pomiary: () => wyslane.map((w) => JSON.parse(w.tresc) as { event: string; props: Record<string, unknown> }),
  };
}

describe("public/_o.js — pomiar czasu na stronie", () => {
  it("po zgodzie wysyła czas widoczności, przewinięcie i przedział okna przy opuszczeniu strony", () => {
    const s = uruchom();
    s.uplyw(12_400);
    s.przewin(600);
    s.opuscStrone();
    expect(s.wyslane[0].adres).toBe("https://api.e-kancelaria.app/track");
    expect(s.pomiary()).toEqual([{ event: "strona_czas", props: { p: "/cennik", t: 12, s: 70, o: "<480" } }]);
  });

  it("zgoda „analityczne” też uruchamia pomiar", () => {
    const s = uruchom({ ciastka: "inne=1; cookie_consent=analytics" });
    s.uplyw(5000);
    s.opuscStrone();
    expect(s.pomiary()).toHaveLength(1);
  });

  it.each([
    ["brak zgody", "inne=1"],
    ["tylko niezbędne", "cookie_consent=essential"],
    ["wartość podobna do zgody", "cookie_consent=allx"],
  ])("bez zgody nic nie wysyła: %s", (_nazwa, ciastka) => {
    const s = uruchom({ ciastka });
    s.uplyw(30_000);
    s.ukryj();
    s.opuscStrone();
    expect(s.wyslane).toHaveLength(0);
  });

  it("nie działa przy sygnale Global Privacy Control ani Do Not Track", () => {
    for (const opcje of [{ gpc: true }, { dnt: "1" }]) {
      const s = uruchom(opcje);
      s.uplyw(30_000);
      s.opuscStrone();
      expect(s.wyslane).toHaveLength(0);
    }
  });

  it("wycofanie zgody w trakcie wizyty zatrzymuje wysyłkę", () => {
    const s = uruchom();
    s.uplyw(10_000);
    s.dokument.cookie = "cookie_consent=essential";
    s.opuscStrone();
    expect(s.wyslane).toHaveLength(0);
  });

  it.each(["/wynik/8ded2e0d-11f7-426a-a32e-209aed018cd6", "/panel", "/panel/sprawy", "/administracja", "/zaloguj", "/rejestracja", "/potwierdz-email", "/wypisz", "/konsultacja/termin/x", "/zamowienie/8ded2e0d-11f7-426a-a32e-209aed018cd6", "/rozbudowa/x", "/lexarena/dostep/x"])(
    "nie mierzy podstrony prywatnej %s", (sciezka) => {
      const s = uruchom({ sciezka });
      s.uplyw(20_000);
      s.opuscStrone();
      expect(s.wyslane).toHaveLength(0);
    });

  it("zastępuje identyfikatory w ścieżce i pomija parametry adresu", () => {
    const s = uruchom({ sciezka: "/porady/8ded2e0d-11f7-426a-a32e-209aed018cd6/abcdef0123456789abcdef01", szukaj: "?email=jan@example.com&token=x" });
    s.uplyw(4000);
    s.opuscStrone();
    expect(s.pomiary()[0].props.p).toBe("/porady/:id/:id");
    expect(JSON.stringify(s.pomiary())).not.toContain("example.com");
  });

  it("przekazuje tylko domenę odsyłającą i oznaczenia kampanii utm_, raz na wejście", () => {
    const s = uruchom({
      odsylacz: "https://www.google.com/search?q=poufne+zapytanie",
      szukaj: "?utm_source=newsletter&utm_medium=email&utm_campaign=jesien+2026&gclid=ABC&utm_term=<script>",
    });
    s.uplyw(3000);
    s.ukryj();
    s.pokaz();
    s.uplyw(2000);
    s.opuscStrone();
    const [pierwszy, drugi] = s.pomiary();
    expect(pierwszy.props).toMatchObject({ r: "www.google.com", u: { utm_source: "newsletter", utm_medium: "email", utm_campaign: "jesien 2026" } });
    expect(JSON.stringify(pierwszy)).not.toContain("poufne");
    expect(JSON.stringify(pierwszy)).not.toContain("gclid");
    expect(drugi.props.r).toBeUndefined();
    expect(drugi.props.u).toBeUndefined();
  });

  it("pomija odsyłacz z tej samej domeny", () => {
    const s = uruchom({ odsylacz: "https://e-kancelaria.app/cennik" });
    s.uplyw(2000);
    s.opuscStrone();
    expect(s.pomiary()[0].props.r).toBeUndefined();
  });

  it("liczy tylko czas widoczności: karta ukryta nie wydłuża pomiaru", () => {
    const s = uruchom();
    s.uplyw(4000);
    s.ukryj();
    s.uplyw(600_000);
    s.pokaz();
    s.uplyw(3000);
    s.opuscStrone();
    expect(s.pomiary().map((m) => m.props.t)).toEqual([4, 3]);
  });

  it("nie wysyła pomiaru krótszego niż sekunda", () => {
    const s = uruchom();
    s.uplyw(400);
    s.opuscStrone();
    expect(s.wyslane).toHaveLength(0);
  });

  it("przejście wewnątrz aplikacji wysyła poprzednią podstronę i zaczyna nową", () => {
    const s = uruchom({ sciezka: "/cennik" });
    s.uplyw(7000);
    s.przewin(1200);
    s.historia.pushState(null, "", "/przepisy/kodeks-cywilny/art-118");
    s.okno.pageYOffset = 0;
    s.uplyw(9000);
    s.opuscStrone();
    expect(s.pomiary().map((m) => [m.props.p, m.props.t, m.props.s])).toEqual([
      ["/cennik", 7, 100],
      ["/przepisy/kodeks-cywilny/art-118", 9, 40],
    ]);
  });

  it("zmiana samego parametru adresu nie dzieli pomiaru", () => {
    const s = uruchom({ sciezka: "/zgloszenie" });
    s.uplyw(3000);
    s.historia.replaceState(null, "", "/zgloszenie?krok=2");
    s.uplyw(3000);
    s.opuscStrone();
    expect(s.pomiary()).toHaveLength(1);
    expect(s.pomiary()[0].props.t).toBe(6);
  });

  it.each([[479, "<480"], [480, "480-767"], [767, "480-767"], [768, "768-1023"], [1023, "768-1023"], [1024, "1024-1439"], [1439, "1024-1439"], [1440, "1440+"]])(
    "szerokość okna %i trafia do przedziału %s", (szerokosc, przedzial) => {
      const s = uruchom({ szerokosc });
      s.uplyw(2000);
      s.opuscStrone();
      expect(s.pomiary()[0].props.o).toBe(przedzial);
    });

  it("nie zapisuje nic w pamięci przeglądarki i nie ustawia cookies", () => {
    expect(KOD).not.toMatch(/localStorage|sessionStorage|indexedDB/);
    expect(KOD).not.toMatch(/document\.cookie\s*=/);
  });
});
