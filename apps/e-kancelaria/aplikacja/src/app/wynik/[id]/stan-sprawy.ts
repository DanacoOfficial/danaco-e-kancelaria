// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Stany sprawy z Workera, w których analiza już nie ruszy: strona wyniku kończy odpytywanie komunikatem.

const KOMUNIKATY_KONCOWE: Record<string, string> = {
  refunded: "Płatność za tę sprawę została zwrócona, więc analiza nie zostanie wykonana. "
    + "W razie pytań napisz na support@e-kancelaria.app.",
};

/** Komunikat dla stanu końcowego bez wyniku albo null, gdy analiza trwa lub czeka na płatność. */
export function komunikatStanuKoncowego(status: string): string | null {
  return KOMUNIKATY_KONCOWE[status] ?? null;
}

export type RodzajKomunikatuPlatnosci = "czeka" | "ponow" | "koncowy";

export interface KomunikatPlatnosci {
  rodzaj: RodzajKomunikatuPlatnosci;
  tekst: string;
  /** Etykieta przycisku (tylko rodzaj „ponow”). */
  przycisk?: string;
}

/** Po tylu ms bez zmiany sprawa „pending” bez śladu płatności jest uznana za nieopłaconą (webhook może się spóźnić). */
export const PROG_BRAKU_PLATNOSCI_MS = 2 * 60 * 1000;
/** Płatność rozliczana przez operatora (Klarna, przelew) – odpytywanie rzadsze i bez limitu 35 minut. */
export const ODSTEP_ROZLICZANIA_MS = 60_000;

/**
 * Komunikat o płatności dla sprawy „pending” (null: analiza w toku albo pole nieznane).
 * Brak śladu płatności (null) liczy się dopiero po `oczekiwanoDlugo`.
 */
export function komunikatPlatnosci(
  status: string, platnosc: string | null | undefined, oczekiwanoDlugo = false,
): KomunikatPlatnosci | null {
  if (status !== "pending") return null;
  if (platnosc === "oczekuje") {
    return {
      rodzaj: "czeka",
      tekst: "Płatność jest rozliczana przez operatora (np. Klarna, przelew). "
        + "Analiza ruszy automatycznie po zaksięgowaniu – nie płać ponownie.",
    };
  }
  if (platnosc === "nieudana") {
    return { rodzaj: "ponow", tekst: "Płatność nie powiodła się.", przycisk: "Wróć do płatności" };
  }
  if (platnosc === "do_wyjasnienia") {
    return {
      rodzaj: "koncowy",
      tekst: "Płatność za to zgłoszenie wpłynęła i jest weryfikowana ręcznie. "
        + "Napisz na support@e-kancelaria.app – pomożemy.",
    };
  }
  if (!platnosc && oczekiwanoDlugo) {
    return { rodzaj: "ponow", tekst: "Zgłoszenie czeka na płatność.", przycisk: "Przejdź do płatności" };
  }
  return null;
}

/** Powrót do płatności: kreator odtworzy sprawę ze szkicu w sessionStorage; pakiet z ?pakiet=. */
export function adresPonowieniaPlatnosci(plan: string | null | undefined): string {
  return plan ? `/zgloszenie?pakiet=${encodeURIComponent(plan)}` : "/zgloszenie";
}

/** Karta „Wybierz termin konsultacji” tylko dla pakietu konsultacji i sprawy z tokenem. */
export function adresTerminuKonsultacji(
  plan: string | null | undefined, sprawa: string, token: string | null | undefined, planKonsultacji: string,
): string | null {
  if (!plan || plan !== planKonsultacji || !token) return null;
  return `/konsultacja/termin/${sprawa}?token=${encodeURIComponent(token)}`;
}
