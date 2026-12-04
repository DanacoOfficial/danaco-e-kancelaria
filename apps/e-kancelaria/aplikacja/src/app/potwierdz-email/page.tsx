// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { cookies } from "next/headers";
import Link from "next/link";
import { adresSerwisu } from "@/lib/strefa-klienta";

export const dynamic = "force-dynamic";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Komunikaty dla nieudanego potwierdzenia adresu.
 * Klucze odpowiadaja parametrowi `blad`, ktory Worker dokleja przy powrocie
 * z /auth/verify. Bez tego klient zostawal na domenie api z surowym JSON-em.
 */
const KOMUNIKATY: Record<
  string,
  { tytul: string; tresc: string; akcja: string; adres: string }
> = {
  "nieprawidlowy": {
    tytul: "Ten link jest nieprawidłowy",
    tresc:
      "Adres mógł zostać skrócony albo uszkodzony przez program pocztowy. Poproś o nowy link — wyślemy go na ten sam adres e-mail.",
    akcja: "Poproś o nowy link",
    adres: "/zaloguj",
  },
  "adres-zajety": {
    tytul: "Ten adres ma już konto",
    tresc:
      "Nowy adres e-mail jest przypisany do innego konta w e-kancelaria.app. Adres Twojego konta pozostał bez zmian. Zaloguj się i podaj inny adres.",
    akcja: "Wróć do konta",
    adres: "/panel",
  },
  "uzyty": {
    tytul: "Ten link został już użyty",
    tresc:
      "Twoje konto jest aktywne — link aktywacyjny działa tylko raz. Zaloguj się, żeby zobaczyć swoje analizy i pisma.",
    akcja: "Zaloguj się",
    adres: "/zaloguj",
  },
  "wygasl": {
    tytul: "Link stracił ważność",
    tresc:
      "Link aktywacyjny jest ważny 24 godziny. Poproś o nowy — zajmie to chwilę, a Twoje zamówienie i analiza czekają na koncie.",
    akcja: "Poproś o nowy link",
    adres: "/zaloguj",
  },
  "blad-sesji": {
    tytul: "Nie udało się zalogować",
    tresc:
      "Dla tego adresu nie ma jeszcze konta, więc nie było czego zalogować. Załóż konto — zajmie to chwilę i nic nie kosztuje. Jeśli konto masz, a to się powtarza, napisz na support@e-kancelaria.app.",
    akcja: "Załóż konto",
    adres: "/rejestracja",
  },
  "brak-tokenu": {
    tytul: "Brak tokenu",
    tresc:
      "Ten adres działa tylko z linkiem przesłanym na email. Sprawdź skrzynkę albo poproś o nowy link logowania.",
    akcja: "Przejdź do logowania",
    adres: "/zaloguj",
  },
};

const DOMYSLNY = KOMUNIKATY["brak-tokenu"];

// Nagłówek zgodny z celem odsyłacza: link z rejestracji nie jest „logowaniem”.
const TYTUL: Record<string, string> = {
  login: "Potwierdź logowanie",
  "signup-verify": "Potwierdź założenie konta",
  "email-change": "Potwierdź zmianę adresu",
};

const CEL: Record<string, string> = {
  login: "Zaloguj się",
  "signup-verify": "Załóż konto i zaloguj się",
  "email-change": "Potwierdź nowy adres e-mail",
};

export default async function PotwierdzEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; purpose?: string; blad?: string }>;
}) {
  const sp = await searchParams;
  const token = (sp.token || "").slice(0, 256);
  const purpose = (sp.purpose || "login").slice(0, 40);

  // Odsyłacz nie loguje sam (SEC-03): cudzy, niezużyty odsyłacz otwarty w tej przeglądarce przełączałby
  // ją na konto nadawcy. Token zużywa dopiero świadomie wysłany formularz POST do Workera.
  if (token) {
    const zalogowany = Boolean((await cookies()).get("ek_session")?.value);
    return (
      <main id="main-content" tabIndex={-1} className="min-h-dvh flex items-center justify-center bg-[var(--color-bg-page)] px-6">
        <div className="max-w-md w-full text-center bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-8">
          <h1 className="text-2xl font-bold mb-3 font-display">
            {TYTUL[purpose] ?? TYTUL.login}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            Kliknij przycisk, jeśli to Ty poprosiłeś o ten odsyłacz w e-kancelaria.app. Odsyłacz działa raz.
          </p>
          {zalogowany && (
            <p role="note" className="text-sm text-[var(--color-warning)] mb-4">
              Ta przeglądarka jest już zalogowana. Potwierdzenie przełączy ją na konto z adresu, na który przyszedł
              odsyłacz. Jeśli nie prosiłeś o odsyłacz, zamknij tę stronę.
            </p>
          )}
          <form method="post" action={`${WORKER_URL}/auth/verify`}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="purpose" value={purpose} />
            <button
              type="submit"
              className="inline-flex px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
            >
              {CEL[purpose] ?? CEL.login}
            </button>
          </form>
          <p className="text-xs text-[var(--color-text-muted)] mt-5">
            Nie prosiłeś o odsyłacz? <Link href={adresSerwisu("/")} className="underline">Wróć na stronę główną</Link> — bez potwierdzenia nic się nie zmieni.
          </p>
        </div>
      </main>
    );
  }

  const komunikat = (sp.blad && KOMUNIKATY[sp.blad]) || DOMYSLNY;

  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh flex items-center justify-center bg-[var(--color-bg-page)] px-6">
      <div className="max-w-md w-full text-center bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-8">
        <h1 className="text-2xl font-bold mb-3 font-display">{komunikat.tytul}</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">{komunikat.tresc}</p>
        <Link
          href={komunikat.adres}
          className="inline-flex px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
        >
          {komunikat.akcja}
        </Link>
      </div>
    </main>
  );
}
