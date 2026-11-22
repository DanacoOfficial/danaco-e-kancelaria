// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Zdarzenia lejka (fire-and-forget): gtag, PostHog i własny /track Workera, wszystko wyłącznie po zgodzie.

import { TAG_TYLKO_PO_ZGODZIE, przekazZdarzenieKreatora } from "@/lib/google-ads";
import { utrwalZrodlo, zrodloRuchu, zrodloWejsciaZPamieci, zrodloZapisane } from "@/lib/zrodlo-ruchu";

type GtagFn = (command: string, eventName: string, params?: Record<string, unknown>) => void;
type PostHogClient = { capture: (event: string, props?: Record<string, unknown>) => void };

declare global {
  interface Window {
    gtag?: GtagFn;
    posthog?: PostHogClient;
  }
}

export function trackFunnel(event: string, props: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;

  const safeProps = sanitizeProps(props);

  try {
    const zgoda = maZgodeAnalityczna();
    // Tag Google jest na stronie od pierwszego wejścia (Consent Mode v2, tryb zaawansowany): bez zgody gtag wysyła
    // zdarzenia jako pingi bez plików cookie (modelowanie konwersji); w trybie podstawowym dopiero po zgodzie.
    if (window.gtag && (zgoda || !TAG_TYLKO_PO_ZGODZIE)) window.gtag("event", event, safeProps);
    // Anonimowy dzienny licznik lejka w Workerze: bez cookies, identyfikatora sesji i danych osobowych, także bez zgody.
    licznikAnonimowy(event, safeProps);
    // PostHog zostaje w oknie po wycofaniu zgody, więc i on wymaga jej przy każdym zdarzeniu.
    if (window.posthog && zgoda) window.posthog.capture(event, safeProps);
    przekazZdarzenieKreatora(event, safeProps);
    if (zgoda) {
      const WORKER = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";
      fetch(`${WORKER}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, sid: sesjaPomiaru(), props: { ...safeProps, ...zrodloSesji() } }),
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Tracking failures are non-fatal
  }
}

const WORKER_LICZNIKA = () => process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/** Zdarzenie lejka → wpis licznika (zdarzenie, krok); null, gdy zdarzenie nie należy do lejka sprzedaży. */
export function wpisLicznikaLejka(event: string, props: Record<string, unknown>): { zdarzenie: string; krok?: string } | null {
  const tekst = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : undefined);
  switch (event) {
    case "category_selected": return { zdarzenie: "start_kreatora" };
    case "wizard_step_enter": return { zdarzenie: "krok", krok: tekst(props.step) };
    case "plan_selected": return { zdarzenie: "wybor_pakietu", krok: tekst(props.pakiet) };
    case "checkout_redirect": return { zdarzenie: "przejscie_do_kasy", krok: tekst(props.planId) };
    default: return null;
  }
}

/** Wysyła do Workera tylko: zdarzenie, kanał i kampanię wejścia, krok. Bez sid, adresu strony, gclid, cookies i storage. */
export function wyslijLicznik(wpis: { zdarzenie: string; krok?: string }): void {
  const z = zrodloWejsciaZPamieci();
  fetch(`${WORKER_LICZNIKA()}/licznik`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...wpis, kanal: z?.kanal, kampania: z?.kampania }),
    keepalive: true,
    credentials: "omit",
  }).catch(() => {});
}

function licznikAnonimowy(event: string, props: Record<string, unknown>): void {
  const wpis = wpisLicznikaLejka(event, props);
  if (wpis) wyslijLicznik(wpis);
}

/** Wejście na stronę z zewnątrz (reklama, wyszukiwarka, odsyłacz, wpis bezpośredni): raz na pełne załadowanie. */
export function licznikWejscia(): void {
  if (typeof window === "undefined") return;
  try {
    const odsylacz = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
    if (odsylacz === "e-kancelaria.app" || odsylacz.endsWith(".e-kancelaria.app")) return;
    wyslijLicznik({ zdarzenie: "wejscie" });
  } catch {
    // pomiar nie blokuje strony
  }
}

function maZgodeAnalityczna(): boolean {
  if (typeof document === "undefined") return false;
  const e = document.cookie.split("; ").find((c) => c.startsWith("cookie_consent="));
  const v = e ? e.split("=")[1] : "";
  return v === "all" || v === "analytics";
}

function sesjaPomiaru(): string {
  if (typeof window === "undefined") return "";
  try {
    let s = sessionStorage.getItem("lexai_pomiar_sid");
    if (!s) { s = "s_" + Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("lexai_pomiar_sid", s); }
    return s;
  } catch { return ""; }
}

// Źródło wejścia w sesji (kanał, źródło, numer kampanii) ze strony wejścia, dopisywane do zdarzeń własnego pomiaru.
function zrodloSesji(): Record<string, string> {
  try {
    utrwalZrodlo(sessionStorage);
    const z = zrodloZapisane(sessionStorage) ?? zrodloRuchu(window.location.href, document.referrer);
    return { zr: z.kanal ?? "", ...(z.zrodlo ? { zrz: z.zrodlo } : {}), ...(z.kampania ? { kam: z.kampania } : {}) };
  } catch {
    return {};
  }
}

export function identifyUser(email: string, traits: Record<string, unknown> = {}): void {
  if (typeof window === "undefined" || !maZgodeAnalityczna()) return;

  const hashedId = hashEmail(email);

  try {
    if (window.gtag) {
      window.gtag("set", "user_properties", { user_id: hashedId, ...traits });
    }
    if (window.posthog && (window.posthog as PostHogClient & { identify?: (id: string, props?: Record<string, unknown>) => void }).identify) {
      (window.posthog as PostHogClient & { identify: (id: string, props?: Record<string, unknown>) => void }).identify(hashedId, traits);
    }
  } catch {
    // ignore
  }
}

/** Usuń PII z propsów. */
function sanitizeProps(props: Record<string, unknown>): Record<string, unknown> {
  const blocked = new Set(["email", "phone", "tel", "address", "fullName", "name"]);
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(props)) {
    if (blocked.has(key)) continue;
    out[key] = val;
  }
  return out;
}

// Pseudonim adresu (djb2), nie zabezpieczenie.
function hashEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  let h = 5381;
  for (let i = 0; i < normalized.length; i++) {
    h = ((h << 5) + h) + normalized.charCodeAt(i);
    h |= 0;
  }
  return "u_" + Math.abs(h).toString(36);
}
