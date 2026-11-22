// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Konto klienta po stronie witryny: typy odpowiedzi Workera (/konto/*) i pomocniki panelu.
// Przelicznik kredytów na zapytania AI zna wyłącznie Worker; witryna pokazuje saldo w kredytach.

export const WORKER_URL_KONTA = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export interface StanKonta {
  email: string;
  plan: {
    id: string;
    nazwa: string;
    przestrzenB: number;
    zapytanAiTydzien: number;
    /** Plan przyznany przez obsługę serwisu: bez opłat i bez terminu. */
    przyznany?: boolean;
    abonament: {
      produktId: string;
      nazwa: string;
      status: string;
      dostep: boolean;
      oplaconyDo: number | null;
      rezygnacjaAt: number | null;
      okresMiesiecy: number;
    } | null;
  };
  przestrzen: {
    zajeteB: number; limitB: number; plikow: number; przekroczona: boolean;
    koniecPlanuAt?: number | null; usuwanaPo?: number | null;
    /** true, gdy termin usunięcia treści po nieopłaconym planie już minął (komunikat w czasie przeszłym). */
    terminMinal?: boolean;
  };
  lexAi: {
    limitTygodniowy: number;
    wykorzystaneWTygodniu: number;
    odnowienieAt: number;
    zapytaniaJednorazowe: number;
    kredyty: number;
  };
}

export interface PozycjaPrzestrzeni {
  id: string;
  rodzaj: "plik" | "notatka" | "eksport-lex";
  nazwa: string;
  typ: string;
  rozmiar: number;
  zrodlo: Record<string, string> | null;
  created_at: number;
  updated_at: number;
}

export interface AnalizaWPrzestrzeni {
  id: string;
  category: string;
  plan: string;
  konto_bajty: number;
  konto_zachowane_at: number;
  created_at: number;
}

const STATUSY_BLOKUJACE_ZAKUP = ["aktywny", "zalegly", "rezygnacja", "wstrzymany"]; // Worker: STATUSY_TRWAJACE

/** Plan bez dostępu (np. wstrzymany), przy którym Worker odmawia zakupu nowego planu. */
export function planBlokujacyZakup(stan: Pick<StanKonta, "plan">): NonNullable<StanKonta["plan"]["abonament"]> | null {
  const ab = stan.plan.abonament;
  return ab && !ab.dostep && STATUSY_BLOKUJACE_ZAKUP.includes(ab.status) ? ab : null;
}

/** Cena eksportu danych konta w groszach netto (Regulamin § 8d ust. 11). */
export const CENA_EKSPORTU_NETTO_GR = 49_900;

/** Typy plików, które można dołączyć do zlecenia analizy (jak w kreatorze). */
export const TYPY_DO_ANALIZY = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const MAKS_PLIKU_DO_ANALIZY_B = 20 * 1024 * 1024;

export function mozeTrafiacDoAnalizy(p: Pick<PozycjaPrzestrzeni, "typ" | "rozmiar">): boolean {
  return TYPY_DO_ANALIZY.includes(p.typ.split(";")[0]) && p.rozmiar <= MAKS_PLIKU_DO_ANALIZY_B;
}

/** Rozmiar jak w panelu: „512 KB”, „1,5 MB”, „1 GB”. */
export function czytelnyRozmiar(bajty: number): string {
  const MB = 1024 * 1024;
  if (bajty >= 1024 * MB) return `${(bajty / (1024 * MB)).toFixed(bajty % (1024 * MB) === 0 ? 0 : 1).replace(".", ",")} GB`;
  if (bajty >= MB) return `${(bajty / MB).toFixed(bajty % MB === 0 ? 0 : 1).replace(".", ",")} MB`;
  return `${Math.max(bajty > 0 ? 1 : 0, Math.round(bajty / 1024))} KB`;
}

/** Udział zajętej przestrzeni w procentach (0–100) do paska postępu. */
export function procentPrzestrzeni(zajeteB: number, limitB: number): number {
  if (limitB <= 0) return 100;
  return Math.min(100, Math.round((zajeteB / limitB) * 100));
}

/** Stan konta z przeglądarki; null = brak sesji albo błąd. */
export async function pobierzStanKonta(): Promise<StanKonta | null> {
  const res = await fetch(`${WORKER_URL_KONTA}/konto/stan`, { credentials: "include", cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as StanKonta;
}

/** Wywołanie trasy konta z przeglądarki; błąd Workera staje się wyjątkiem z jego komunikatem. */
export async function zadanieKonta<T = Record<string, unknown>>(sciezka: string, opcje: RequestInit = {}): Promise<T> {
  const res = await fetch(`${WORKER_URL_KONTA}${sciezka}`, { credentials: "include", cache: "no-store", ...opcje });
  const d = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(d.error || "Operacja nie powiodła się.");
  return d;
}
