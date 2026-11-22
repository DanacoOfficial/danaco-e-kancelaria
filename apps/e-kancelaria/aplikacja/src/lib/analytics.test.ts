// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";

// Ten plik sprawdza tryb podstawowy; tryb zaawansowany (domyślny) i licznik anonimowy — analytics-bez-zgody.test.ts.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_GOOGLE_ADS_TRYB = "podstawowy";
});

// Polyfill `window` dla testów — vitest config jest w env "node"
beforeAll(() => {
  if (typeof (globalThis as { window?: unknown }).window === "undefined") {
    (globalThis as { window: typeof globalThis }).window = globalThis;
  }
});

const zapytania: unknown[][] = [];
let zgodaWCiasteczku = "cookie_consent=analytics";

beforeAll(() => {
  vi.stubGlobal("document", {
    get cookie() {
      return zgodaWCiasteczku;
    },
  });
  vi.stubGlobal("fetch", (...a: unknown[]) => {
    zapytania.push(a);
    return Promise.resolve(new Response("{}"));
  });
});

// Import po polyfill — `typeof window === "undefined"` test w analytics.ts musi przejść
import { trackFunnel, identifyUser } from "./analytics";

describe("trackFunnel", () => {
  beforeEach(() => {
    (window as unknown as { gtag?: unknown }).gtag = undefined;
    (window as unknown as { posthog?: unknown }).posthog = undefined;
    zgodaWCiasteczku = "cookie_consent=analytics";
    zapytania.length = 0;
  });

  it("bez zgody gtag i własny pomiar nie dostają zdarzenia", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;
    zgodaWCiasteczku = "";

    trackFunnel("form_error", { krok: 1 });

    expect(gtagMock).not.toHaveBeenCalled();
    expect(zapytania).toHaveLength(0);
  });

  it("PostHog załadowany przed wycofaniem zgody nie dostaje zdarzeń bez zgody", () => {
    const capture = vi.fn();
    (window as unknown as { posthog: { capture: typeof capture } }).posthog = { capture };
    zgodaWCiasteczku = "cookie_consent=essential";

    trackFunnel("plan_selected", { pakiet: "basic" });

    expect(capture).not.toHaveBeenCalled();
  });

  it("po zgodzie analitycznej własny pomiar dostaje zdarzenie ze źródłem ruchu", () => {
    trackFunnel("plan_selected", { pakiet: "basic" });

    // Własny pomiar ze zgodą (/track) plus anonimowy licznik (/licznik), który idzie niezależnie od zgody.
    const sledzenie = zapytania.filter((z) => String(z[0]).endsWith("/track"));
    expect(sledzenie).toHaveLength(1);
    expect(zapytania.filter((z) => String(z[0]).endsWith("/licznik"))).toHaveLength(1);
    const cialo = JSON.parse((sledzenie[0][1] as { body: string }).body) as { event: string; props: Record<string, unknown> };
    expect(cialo.event).toBe("plan_selected");
    expect(cialo.props.pakiet).toBe("basic");
  });

  it("nie rzuca błędu gdy ani gtag ani posthog nie są załadowane", () => {
    expect(() => trackFunnel("test_event", { foo: "bar" })).not.toThrow();
  });

  it("wysyła event przez gtag jeśli załadowany", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;

    trackFunnel("checkout_initiated", { planId: "pro" });

    expect(gtagMock).toHaveBeenCalledWith("event", "checkout_initiated", { planId: "pro" });
  });

  it("wysyła event przez posthog jeśli załadowany", () => {
    const captureMock = vi.fn();
    (window as unknown as { posthog: { capture: typeof captureMock } }).posthog = { capture: captureMock };

    trackFunnel("wizard_step_enter", { step: 1 });

    expect(captureMock).toHaveBeenCalledWith("wizard_step_enter", { step: 1 });
  });

  it("sanityzuje PII — usuwa email z propsów", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;

    trackFunnel("checkout_initiated", {
      planId: "pro",
      email: "user@example.com",
      name: "Jan Kowalski",
      phone: "+48 600 600 600",
    });

    expect(gtagMock).toHaveBeenCalledWith("event", "checkout_initiated", { planId: "pro" });
  });

  it("nie wybucha gdy gtag rzuca błędem", () => {
    (window as unknown as { gtag: () => never }).gtag = () => {
      throw new Error("network failed");
    };
    expect(() => trackFunnel("event", {})).not.toThrow();
  });

  it("nie wybucha gdy posthog rzuca błędem", () => {
    (window as unknown as { posthog: { capture: () => never } }).posthog = {
      capture: () => {
        throw new Error("posthog crashed");
      },
    };
    expect(() => trackFunnel("event", {})).not.toThrow();
  });
});

describe("identifyUser", () => {
  beforeEach(() => {
    (window as unknown as { gtag?: unknown }).gtag = undefined;
    (window as unknown as { posthog?: unknown }).posthog = undefined;
    zgodaWCiasteczku = "cookie_consent=analytics";
  });

  it("bez zgody nie wysyła niczego", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;
    zgodaWCiasteczku = "";

    identifyUser("jan@example.com");

    expect(gtagMock).not.toHaveBeenCalled();
  });

  it("hashuje email — nie wysyła plaintextu", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;

    identifyUser("jan.kowalski@example.com", { planId: "pro" });

    const call = gtagMock.mock.calls[0];
    expect(call[0]).toBe("set");
    expect(call[1]).toBe("user_properties");
    const props = call[2] as { user_id: string };
    expect(props.user_id).toMatch(/^u_/);
    expect(props.user_id).not.toContain("jan.kowalski");
    expect(props.user_id).not.toContain("@");
  });

  it("ten sam email = ten sam hash (deterministic)", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;

    identifyUser("test@e-kancelaria.app");
    identifyUser("TEST@E-KANCELARIA.APP"); // case insensitive
    identifyUser(" test@e-kancelaria.app "); // whitespace tolerant

    const h1 = (gtagMock.mock.calls[0][2] as { user_id: string }).user_id;
    const h2 = (gtagMock.mock.calls[1][2] as { user_id: string }).user_id;
    const h3 = (gtagMock.mock.calls[2][2] as { user_id: string }).user_id;

    expect(h1).toBe(h2);
    expect(h2).toBe(h3);
  });

  it("różne emaile = różne hashe", () => {
    const gtagMock = vi.fn();
    (window as unknown as { gtag: typeof gtagMock }).gtag = gtagMock;

    identifyUser("a@example.com");
    identifyUser("b@example.com");

    const h1 = (gtagMock.mock.calls[0][2] as { user_id: string }).user_id;
    const h2 = (gtagMock.mock.calls[1][2] as { user_id: string }).user_id;

    expect(h1).not.toBe(h2);
  });
});
