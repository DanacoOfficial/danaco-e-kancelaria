import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";

// Polyfill `window` dla testów — vitest config jest w env "node"
beforeAll(() => {
  if (typeof (globalThis as { window?: unknown }).window === "undefined") {
    (globalThis as { window: typeof globalThis }).window = globalThis;
  }
});

// Import po polyfill — `typeof window === "undefined"` test w analytics.ts musi przejść
import { trackFunnel, identifyUser } from "./analytics";

describe("trackFunnel", () => {
  beforeEach(() => {
    (window as unknown as { gtag?: unknown }).gtag = undefined;
    (window as unknown as { posthog?: unknown }).posthog = undefined;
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
