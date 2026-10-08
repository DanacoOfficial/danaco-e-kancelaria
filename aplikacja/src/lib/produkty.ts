import { categories } from "@/data/categories";

/** Adres Workera widziany z przeglądarki (zamówienia, oferta, dostęp po zakupie). */
export const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export type GrupaProduktu = "b2b" | "rodzinny" | "lexarena" | "vip" | "konto" | "kredyty";

/** Produkty z automatyczną ścieżką zakupu; identyfikatory jak w Workerze (worker/src/lib/produkty.ts). */
export const GRUPY_PRODUKTOW: Readonly<Record<string, GrupaProduktu>> = {
  "b2b-starter": "b2b",
  "b2b-professional": "b2b",
  "b2b-enterprise": "b2b",
  "pakiet-rodzinny": "rodzinny",
  "lexarena-solo": "lexarena",
  "lexarena-live": "lexarena",
  "lexarena-premium": "lexarena",
  "analiza-vip": "vip",
  "konto-podstawowe": "konto",
  "konto-premium": "konto",
  "konto-kancelaria": "konto",
  "kredyty-zapytanie": "kredyty",
  "kredyty-100": "kredyty",
  "kredyty-200": "kredyty",
};

/** Kategorie przyjmowane przez Workera (VALID_CATEGORIES). */
export const KATEGORIE_WORKERA = [
  "pismo-sad", "umowa-podpis", "sprawa-umowa", "rozwod", "windykacja",
  "wyrok-odwolanie", "podejrzany", "praca", "firma", "spadek", "konsument", "inne",
] as const;

export const KATEGORIE_ZAMOWIEN = categories
  .filter((k) => (KATEGORIE_WORKERA as readonly string[]).includes(k.id))
  .map((k) => ({ id: k.id, etykieta: k.label }));

/** LexArena nie obsługuje spraw karnych (FAQ strony), więc lista rodzajów sprawy ich nie zawiera. */
export const KATEGORIE_LEXARENY = KATEGORIE_ZAMOWIEN.filter((k) => k.id !== "podejrzany");

export interface OfertaProduktu {
  id: string;
  nazwa: string;
  rodzaj: "abonament" | "jednorazowy";
  dostepny: boolean;
  kwotaGr: number | null;
  waluta: "pln" | "eur";
  cenaWczesnaGr: number | null;
  /** Plany konta i kredyty: cena netto za cały okres płatności (kwotaGr jest wtedy ceną brutto). */
  cenaNettoGr?: number | null;
  /** Abonament: okres płatności w miesiącach (1 albo 12). */
  okresMiesiecy?: number | null;
  /** Zakup tylko z zalogowanego konta (plan konta, kredyty). */
  wymagaKonta?: boolean;
}

/** Okres płatności abonamentu do opisu ceny: „miesiąc” albo „rok”. */
export function okresPlatnosci(okresMiesiecy: number | null | undefined): "miesiąc" | "rok" {
  return okresMiesiecy === 12 ? "rok" : "miesiąc";
}

/**
 * Cena planu konta albo kredytów jak na stronie: wyłącznie netto (za okres przy abonamencie).
 * Kwotę brutto z VAT pokazuje dopiero kasa Stripe.
 */
export function opisCenyNetto(nettoGr: number, waluta: "pln" | "eur", okresMiesiecy: number | null | undefined): string {
  const kwota = `${formatKwoty(nettoGr, waluta)} netto`;
  return okresMiesiecy ? `${kwota} / ${okresPlatnosci(okresMiesiecy)}` : kwota;
}

/** Kwota w groszach/centach zapisana jak na stronie: „799 zł”, „1 499 zł”, „49 €”. */
export function formatKwoty(kwotaGr: number, waluta: "pln" | "eur"): string {
  const liczba = kwotaGr / 100;
  const tekst = Number.isInteger(liczba)
    ? String(liczba).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
    : liczba.toFixed(2).replace(".", ",");
  return `${tekst} ${waluta === "eur" ? "€" : "zł"}`;
}

let oferta: Promise<Record<string, OfertaProduktu>> | null = null;

/** Oferta z Workera (dostępność i ceny); wynik jest pamiętany do końca życia strony. */
export function pobierzOferte(): Promise<Record<string, OfertaProduktu>> {
  if (!oferta) {
    oferta = fetch(`${WORKER_URL}/oferta/produkty`, { credentials: "omit" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`oferta ${res.status}`);
        const d = (await res.json()) as { produkty: OfertaProduktu[] };
        return Object.fromEntries(d.produkty.map((p) => [p.id, p]));
      })
      .catch((err) => {
        oferta = null;
        throw err;
      });
  }
  return oferta;
}
