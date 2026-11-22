// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect } from "vitest";
import vm from "node:vm";
import {
  SKRYPT_CONSENT_MODE, planTaguGoogle, skryptKonfiguracji, stanZgodyGoogle, wartoscZgody, zgodaAnalityczna, zgodaReklamowa,
} from "./consent-mode";

type Wywolanie = unknown[];

function uruchom(ciastka: string) {
  const sluchacze: Record<string, ((e: unknown) => void)[]> = {};
  const sandbox: Record<string, unknown> = {
    document: { cookie: ciastka },
    addEventListener: (nazwa: string, f: (e: unknown) => void) => {
      (sluchacze[nazwa] ??= []).push(f);
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(SKRYPT_CONSENT_MODE, sandbox);
  const warstwa = sandbox.dataLayer as ArrayLike<unknown>[];
  const wywolania = (): Wywolanie[] => Array.from(warstwa).map((a) => Array.from(a));
  const zmiana = (wartosc: string) => sluchacze["cookie-consent:change"]?.forEach((f) => f({ detail: { value: wartosc } }));
  return { wywolania, zmiana };
}

describe("stanZgodyGoogle", () => {
  it("all daje reklamy i statystyki", () => {
    expect(stanZgodyGoogle("all")).toEqual({
      ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted",
    });
  });

  it("analytics daje tylko statystyki", () => {
    expect(stanZgodyGoogle("analytics")).toEqual({
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted",
    });
  });

  it.each(["essential", "none", "", undefined, null, "cokolwiek"])("%s odmawia wszystkiego", (v) => {
    expect(Object.values(stanZgodyGoogle(v))).toEqual(["denied", "denied", "denied", "denied"]);
  });

  it("zgoda reklamowa tylko dla all", () => {
    expect(zgodaReklamowa("all")).toBe(true);
    expect(zgodaReklamowa("analytics")).toBe(false);
    expect(zgodaReklamowa("")).toBe(false);
  });

  it("czyta wartość z ciasteczek", () => {
    expect(wartoscZgody("a=1; cookie_consent=analytics; b=2")).toBe("analytics");
    expect(wartoscZgody("a=1")).toBe("");
  });
});

describe("SKRYPT_CONSENT_MODE", () => {
  it("bez zapisanej zgody tylko domyślna odmowa", () => {
    const { wywolania } = uruchom("");
    const w = wywolania();
    expect(w[0]).toEqual(["consent", "default", {
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied", wait_for_update: 500,
    }]);
    expect(w.some((x) => x[1] === "update")).toBe(false);
  });

  it("zapisane all podnosi cztery zgody po domyślnej odmowie", () => {
    const w = uruchom("cookie_consent=all").wywolania();
    expect(w[0][1]).toBe("default");
    const aktualizacja = w.find((x) => x[1] === "update");
    expect(aktualizacja?.[2]).toEqual(stanZgodyGoogle("all"));
  });

  it("zapisane analytics nie podnosi zgód reklamowych", () => {
    const aktualizacja = uruchom("cookie_consent=analytics").wywolania().find((x) => x[1] === "update");
    expect(aktualizacja?.[2]).toEqual(stanZgodyGoogle("analytics"));
  });

  it("zdarzenie zmiany all, a potem none, odbiera zgody", () => {
    const k = uruchom("");
    k.zmiana("all");
    k.zmiana("none");
    const aktualizacje = k.wywolania().filter((x) => x[1] === "update").map((x) => x[2]);
    expect(aktualizacje).toEqual([stanZgodyGoogle("all"), stanZgodyGoogle("none")]);
  });

  it("ukrywa identyfikatory kliknięcia, gdy brak zgody reklamowej", () => {
    expect(uruchom("").wywolania().some((x) => x[0] === "set" && x[1] === "ads_data_redaction" && x[2] === true)).toBe(true);
  });

  it("przenosi identyfikatory kliknięcia w adresach, gdy brak zgody reklamowej (url_passthrough)", () => {
    expect(uruchom("").wywolania().some((x) => x[0] === "set" && x[1] === "url_passthrough" && x[2] === true)).toBe(true);
  });
});

describe("planTaguGoogle", () => {
  const ADS = "AW-18428421445";
  const GA4 = "G-ABC123XYZ9";

  it("bez zgody w trybie podstawowym nie ładuje gtag.js", () => {
    for (const z of ["", "essential", "none"]) {
      expect(planTaguGoogle(z, ADS, GA4, true)).toEqual({ zrodlo: null, konfiguracje: [] });
    }
  });

  it("zgoda analityczna włącza tylko GA4, bez Google Ads", () => {
    expect(planTaguGoogle("analytics", ADS, GA4, true)).toEqual({ zrodlo: ADS, konfiguracje: [GA4] });
    expect(stanZgodyGoogle("analytics").ad_storage).toBe("denied");
  });

  it("zgoda all włącza Ads i GA4 przy tym samym adresie gtag.js", () => {
    expect(planTaguGoogle("all", ADS, GA4, true)).toEqual({ zrodlo: ADS, konfiguracje: [ADS, GA4] });
  });

  it("gtag.js zawsze z identyfikatora Ads (gtag/js?id=G-… zwraca 404 przy tagach połączonych), GA4 tylko bez Ads", () => {
    for (const z of ["analytics", "all"]) expect(planTaguGoogle(z, ADS, GA4, true).zrodlo).toBe(ADS);
    expect(planTaguGoogle("analytics", "", GA4, true)).toEqual({ zrodlo: GA4, konfiguracje: [GA4] });
  });

  it("zgoda analityczna bez Ads: samodzielny strumień GA4 jako źródło gtag.js i jedyny config", () => {
    const SAM = "G-J1RQP5VRQX";
    expect(planTaguGoogle("analytics", ADS, GA4, true, SAM)).toEqual({ zrodlo: SAM, konfiguracje: [SAM] });
    expect(planTaguGoogle("all", ADS, GA4, true, SAM)).toEqual({ zrodlo: ADS, konfiguracje: [ADS, GA4] });
    expect(planTaguGoogle("analytics", ADS, GA4, false, SAM)).toEqual({ zrodlo: ADS, konfiguracje: [ADS, GA4] });
    expect(planTaguGoogle("analytics", ADS, GA4, true, "G-x');")).toEqual({ zrodlo: ADS, konfiguracje: [GA4] });
  });

  it("bez identyfikatora GA4 zachowanie tagu Ads bez zmian", () => {
    expect(planTaguGoogle("analytics", ADS, undefined, true)).toEqual({ zrodlo: null, konfiguracje: [] });
    expect(planTaguGoogle("all", ADS, "", true)).toEqual({ zrodlo: ADS, konfiguracje: [ADS] });
  });

  it("tryb zaawansowany ładuje Ads i GA4 (strumień połączony) od razu, także bez zgody i po odmowie", () => {
    for (const z of ["", "none", "essential", "analytics", "all"]) {
      expect(planTaguGoogle(z, ADS, GA4, false)).toEqual({ zrodlo: ADS, konfiguracje: [ADS, GA4] });
    }
  });

  it("tryb zaawansowany: strumień samodzielny tylko gdy tag Ads nie działa", () => {
    const SAM = "G-J1RQP5VRQX";
    expect(planTaguGoogle("", ADS, GA4, false, SAM)).toEqual({ zrodlo: ADS, konfiguracje: [ADS, GA4] });
    expect(planTaguGoogle("", "", GA4, false, SAM)).toEqual({ zrodlo: SAM, konfiguracje: [SAM] });
  });

  it("pomija identyfikator spoza wzorca (nie trafia do skryptu)", () => {
    expect(planTaguGoogle("all", ADS, "G-1');alert(1)//", true)).toEqual({ zrodlo: ADS, konfiguracje: [ADS] });
    expect(planTaguGoogle("analytics", ADS, " G-ABC123XYZ9 ", true).konfiguracje).toEqual([GA4]);
  });

  it("zgoda analityczna dla analytics i all", () => {
    expect(zgodaAnalityczna("analytics")).toBe(true);
    expect(zgodaAnalityczna("all")).toBe(true);
    expect(zgodaAnalityczna("essential")).toBe(false);
  });
});

describe("skryptKonfiguracji", () => {
  function wykonaj(kod: string[]) {
    const sandbox: Record<string, unknown> = {};
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    vm.runInContext("window.dataLayer=[];function gtag(){dataLayer.push(arguments);}", sandbox);
    for (const k of kod) vm.runInContext(k, sandbox);
    return Array.from(sandbox.dataLayer as ArrayLike<unknown>[]).map((a) => Array.from(a));
  }

  it("gtag('js') raz, potem config każdego celu; GA4 bez sygnałów Google", () => {
    const w = wykonaj([skryptKonfiguracji("AW-1"), skryptKonfiguracji("G-ABC")]);
    expect(w.map((x) => x[0])).toEqual(["js", "config", "config"]);
    expect(w[1]).toEqual(["config", "AW-1"]);
    expect(w[2]).toEqual(["config", "G-ABC", { allow_google_signals: false, allow_ad_personalization_signals: false }]);
  });
});
