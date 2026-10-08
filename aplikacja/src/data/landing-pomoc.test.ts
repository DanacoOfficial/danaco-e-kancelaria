import { describe, it, expect } from "vitest";
import { POMOC_PORADNIKA, POMOC_TEMATU_MIEJSKIEGO, STRONY_POMOCY, adresKreatoraPomocy, stronaPomocy } from "./landing-pomoc";
import { PORADY } from "./porady";
import { topics } from "./topics";
import { kategoriaZAdresu, podtypZAdresu } from "@/lib/kategoria-zgloszenia";
import { segmentMapy } from "@/lib/mapa-witryny";

const ADRESY_Z_MATERIALOW = [
  "nakaz-zaplaty", "wezwanie-parking", "rozwod", "alimenty", "spadek", "wypowiedzenie-praca",
  "windykacja-komornik", "pismo-procesowe", "umowa", "konsument", "najem",
];

describe("strony /pomoc/<temat>", () => {
  it("obejmują wszystkie adresy z kampanii, kalendarza i specyfikacji marketingu, bez powtórzeń", () => {
    const slugi = STRONY_POMOCY.map((s) => s.slug);
    expect(new Set(slugi).size).toBe(slugi.length);
    expect([...slugi].sort()).toEqual([...ADRESY_Z_MATERIALOW].sort());
  });

  it.each(STRONY_POMOCY.map((s) => [s.slug, s] as const))("%s: kreator rozpoznaje temat i podtyp", (_, s) => {
    const cele = [{ topic: s.topic, podtyp: s.podtyp }, ...(s.ctaDodatkowe ? [s.ctaDodatkowe] : [])];
    for (const c of cele) {
      const q = new URL(adresKreatoraPomocy(c.topic, c.podtyp), "https://e-kancelaria.app").searchParams;
      const kategoria = kategoriaZAdresu(q.get("topic"));
      expect(kategoria).toBe(c.topic);
      expect(podtypZAdresu(kategoria, q.get("podtyp"))).toBe(c.podtyp);
    }
  });

  it.each(STRONY_POMOCY.map((s) => [s.slug, s] as const))("%s: kompletne teksty i limity metadanych", (_, s) => {
    expect(s.title.length).toBeLessThanOrEqual(60);
    expect(s.meta.length).toBeGreaterThanOrEqual(110);
    expect(s.meta.length).toBeLessThanOrEqual(155);
    expect(s.h1 && s.lead && s.termin).toBeTruthy();
    expect(s.dla.length).toBe(3);
    expect(s.dostajesz.length).toBe(4);
    expect(s.faq.length).toBeGreaterThanOrEqual(3);
    for (const [pytanie, odpowiedz] of s.faq) expect(pytanie.endsWith("?") && odpowiedz.length > 20).toBe(true);
  });

  it("odsyłacze do poradników i ze stron miejskich prowadzą do istniejących stron", () => {
    for (const s of STRONY_POMOCY) {
      if (s.poradnik) expect(PORADY.some((p) => p.slug === s.poradnik), s.slug).toBe(true);
    }
    for (const [poradnik, slug] of Object.entries(POMOC_PORADNIKA)) {
      expect(PORADY.some((p) => p.slug === poradnik), poradnik).toBe(true);
      expect(stronaPomocy(slug), slug).toBeDefined();
    }
    for (const [temat, slug] of Object.entries(POMOC_TEMATU_MIEJSKIEGO)) {
      expect(topics.some((t) => t.slug === temat), temat).toBe(true);
      expect(stronaPomocy(slug), slug).toBeDefined();
    }
  });

  it("strony są w mapie witryny", async () => {
    const adresy = new Set((await segmentMapy(0)).map((w) => w.url));
    expect(adresy.has("https://e-kancelaria.app/pomoc")).toBe(true);
    for (const s of STRONY_POMOCY) expect(adresy.has(`https://e-kancelaria.app/pomoc/${s.slug}`), s.slug).toBe(true);
  });
});
