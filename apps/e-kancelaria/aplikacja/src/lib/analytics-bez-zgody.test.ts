// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";

// Tryb zaawansowany jest domyślny (decyzja właściciela z 12.10.2026).
vi.hoisted(() => {
  delete process.env.NEXT_PUBLIC_GOOGLE_ADS_TRYB;
});

beforeAll(() => {
  if (typeof (globalThis as { window?: unknown }).window === "undefined") {
    (globalThis as { window: typeof globalThis }).window = globalThis;
  }
});

const zapytania: unknown[][] = [];
let zgodaWCiasteczku = "";

beforeAll(() => {
  vi.stubGlobal("document", {
    get cookie() {
      return zgodaWCiasteczku;
    },
    referrer: "",
  });
  vi.stubGlobal("fetch", (...a: unknown[]) => {
    zapytania.push(a);
    return Promise.resolve(new Response("{}"));
  });
});

import { licznikWejscia, trackFunnel, wpisLicznikaLejka } from "./analytics";

const licznik = () => zapytania.filter((z) => String(z[0]).endsWith("/licznik"));
const cialo = (z: unknown[]) => JSON.parse((z[1] as { body: string }).body) as Record<string, unknown>;

describe("anonimowy licznik lejka i pingi Google bez zgody", () => {
  beforeEach(() => {
    (window as unknown as { gtag?: unknown }).gtag = undefined;
    (window as unknown as { posthog?: unknown }).posthog = undefined;
    zgodaWCiasteczku = "";
    zapytania.length = 0;
  });

  it("bez zgody gtag dostaje zdarzenie (ping bez cookies), PostHog i /track nie", () => {
    const gtagMock = vi.fn();
    const capture = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;
    (window as unknown as { posthog: { capture: typeof capture } }).posthog = { capture };

    trackFunnel("plan_selected", { pakiet: "basic" });

    expect(gtagMock).toHaveBeenCalledWith("event", "plan_selected", { pakiet: "basic" });
    expect(capture).not.toHaveBeenCalled();
    expect(zapytania.filter((z) => String(z[0]).endsWith("/track"))).toHaveLength(0);
  });

  it("mapowanie zdarzeń lejka na wpisy licznika", () => {
    expect(wpisLicznikaLejka("category_selected", {})).toEqual({ zdarzenie: "start_kreatora" });
    expect(wpisLicznikaLejka("wizard_step_enter", { step: 2 })).toEqual({ zdarzenie: "krok", krok: "2" });
    expect(wpisLicznikaLejka("plan_selected", { pakiet: "pro" })).toEqual({ zdarzenie: "wybor_pakietu", krok: "pro" });
    expect(wpisLicznikaLejka("checkout_redirect", { planId: "pro", totalZl: 399 })).toEqual({ zdarzenie: "przejscie_do_kasy", krok: "pro" });
    expect(wpisLicznikaLejka("form_error", {})).toBeNull();
  });

  it("licznik idzie bez zgody, bez identyfikatora sesji, adresu i danych osobowych, bez poświadczeń", () => {
    trackFunnel("plan_selected", { pakiet: "basic", email: "a@b.pl" });
    expect(licznik()).toHaveLength(1);
    const z = licznik()[0];
    const body = cialo(z);
    expect(Object.keys(body).sort()).toEqual(["kampania", "kanal", "krok", "zdarzenie"].filter((k) => k in body).sort());
    expect(body).toMatchObject({ zdarzenie: "wybor_pakietu", krok: "basic" });
    expect(JSON.stringify(body)).not.toMatch(/sid|session|email|gclid|http/i);
    expect((z[1] as { credentials?: string }).credentials).toBe("omit");
  });

  it("zdarzenie spoza lejka nie idzie do licznika", () => {
    trackFunnel("form_error", { krok: 1 });
    expect(licznik()).toHaveLength(0);
  });

  it("wejście z zewnątrz liczy się raz; przejście z własnej domeny nie", () => {
    (document as unknown as { referrer: string }).referrer = "https://www.google.com/";
    licznikWejscia();
    expect(licznik()).toHaveLength(1);
    expect(cialo(licznik()[0])).toMatchObject({ zdarzenie: "wejscie" });
    (document as unknown as { referrer: string }).referrer = "https://e-kancelaria.app/cennik";
    licznikWejscia();
    expect(licznik()).toHaveLength(1);
  });
});
