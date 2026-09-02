/**
 * Funnel event tracking — best-effort, never blocks user flow.
 *
 * Audyt 2026-05-30 wykazał brak event tracking → latanie na ślepo.
 * Bez danych nie wiadomo gdzie user porzuca funnel.
 *
 * Strategia:
 *   1. window.gtag (Google Analytics 4) — jeśli skrypt GA jest załadowany
 *   2. window.posthog — jeśli PostHog jest zainicjalizowany
 *   3. fetch '/api/track' — fallback do własnego endpointu (TODO: do dodania)
 *
 * Wszystko fire-and-forget — żadne tracking failure nie wpływa na UX.
 */

type GtagFn = (command: string, eventName: string, params?: Record<string, unknown>) => void;
type PostHogClient = { capture: (event: string, props?: Record<string, unknown>) => void };

declare global {
  interface Window {
    gtag?: GtagFn;
    posthog?: PostHogClient;
  }
}

/**
 * Track funnel event. Used przede wszystkim w wizardzie /zgloszenie.
 *
 * @param event — snake_case event name (np. "wizard_step_enter", "checkout_initiated")
 * @param props — dodatkowe wartości (planId, step, error, etc.)
 */
export function trackFunnel(event: string, props: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;

  // Sanityzacja propsów — nie wysyłaj PII (email, IP, etc.)
  const safeProps = sanitizeProps(props);

  try {
    // GA4
    if (window.gtag) {
      window.gtag("event", event, safeProps);
    }
    // PostHog
    if (window.posthog) {
      window.posthog.capture(event, safeProps);
    }
  } catch {
    // Tracking failures are non-fatal
  }
}

/**
 * Identyfikacja użytkownika (po uzyskaniu zgody RODO).
 * Wywoływana po podaniu email w formularzu.
 */
export function identifyUser(email: string, traits: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;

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

/**
 * Prosty deterministic hash email (Browser SubtleCrypto byłby bezpieczniejszy,
 * ale to async i mamy fire-and-forget). Wystarczające jako pseudonim
 * dla cross-session tracking — nie do bezpieczeństwa.
 */
function hashEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  let h = 5381;
  for (let i = 0; i < normalized.length; i++) {
    h = ((h << 5) + h) + normalized.charCodeAt(i);
    h |= 0;
  }
  return "u_" + Math.abs(h).toString(36);
}
