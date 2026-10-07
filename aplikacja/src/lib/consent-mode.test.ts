import { describe, it, expect } from "vitest";
import vm from "node:vm";
import { SKRYPT_CONSENT_MODE, stanZgodyGoogle, wartoscZgody, zgodaReklamowa } from "./consent-mode";

type Wywolanie = unknown[];

function uruchom(ciastka: string) {
  const sluchacze: Record<string, ((e: unknown) => void)[]> = {};
  const piaskownica: Record<string, unknown> = {
    document: { cookie: ciastka },
    addEventListener: (nazwa: string, f: (e: unknown) => void) => {
      (sluchacze[nazwa] ??= []).push(f);
    },
  };
  piaskownica.window = piaskownica;
  vm.createContext(piaskownica);
  vm.runInContext(SKRYPT_CONSENT_MODE, piaskownica);
  const warstwa = piaskownica.dataLayer as ArrayLike<unknown>[];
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
});
