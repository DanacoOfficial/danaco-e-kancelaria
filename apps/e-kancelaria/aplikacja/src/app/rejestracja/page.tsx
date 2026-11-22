// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, UserPlus, CheckCircle2, Search } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useSciezkaPowrotu } from "@/hooks/useSciezkaPowrotu";
import { adresSerwisu } from "@/lib/strefa-klienta";
import { useParametrAdresu } from "@/hooks/useParametrAdresu";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

/**
 * Zakladanie konta. Ten sam mechanizm co logowanie: Worker wysyla odsylacz na
 * adres, a konto powstaje przy jego uzyciu. Osobna strona jest potrzebna, bo
 * wyszukiwarka bazy jest reklamowana jako bezplatna po zalozeniu konta, a do
 * 05.09.2026 zadna trasa zakladania konta nie istniala.
 */
export default function RejestracjaPage() {
  const [email, setEmail] = useState("");
  const [regulamin, setRegulamin] = useState(false);
  const [dane, setDane] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pokazBraki, setPokazBraki] = useState(false);

  const emailPoprawny = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);
  const zgodyPoprawne = regulamin && dane;

  // Sciezka powrotu przychodzi w adresie i idzie do Workera, zeby po
  // potwierdzeniu adresu klient wrocil tam, gdzie zaczynal — razem z fraza,
  // ktora wpisal przed logowaniem.
  // Rejestracja kancelarii (?typ=kancelaria, przycisk na stronie głównej): po potwierdzeniu adresu
  // konto otwiera się na planach z wyróżnionym planem Kancelaria.
  const kancelaria = useParametrAdresu("typ") === "kancelaria";
  const powrotZAdresu = useSciezkaPowrotu();
  const powrot = powrotZAdresu ?? (kancelaria ? "/panel/plan?plan=konto-kancelaria" : null);

  // Fraza wyciagnieta ze sciezki powrotu sluzy wylacznie do pokazania klientowi,
  // ze jego zapytanie nie przepadlo przy logowaniu.
  let fraza: string | null = null;
  if (powrot) {
    const znak = powrot.indexOf("?");
    if (znak >= 0) fraza = new URLSearchParams(powrot.slice(znak + 1)).get("q");
  }

  const adresLogowania = powrotZAdresu ? `/zaloguj?powrot=${encodeURIComponent(powrotZAdresu)}` : "/zaloguj";

  async function obsluzWyslanie(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!emailPoprawny || !zgodyPoprawne) {
      setPokazBraki(true);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${WORKER_URL}/auth/request-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          // Worker zaklada konto WYLACZNIE dla "signup-verify"
          // (handleVerify: if (!userId && (purpose === "signup-verify" || ...))).
          // Przy "login" nowy adres nie dostawal konta, userId zostawal pusty
          // i kazda rejestracja konczyla sie przekierowaniem ?blad=blad-sesji.
          // Dowod 2026-09-05 15:11 UTC: ten sam przebieg z "signup-verify"
          // tworzy konto i wystawia ciasteczko sesji ek_session.
          purpose: "signup-verify",
          terms_accepted: true,
          ...(powrot ? { powrot } : {}),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Nie udało się wysłać odsyłacza. Spróbuj ponownie.");
        return;
      }
      setSent(true);
    } catch {
      setError("Błąd połączenia. Sprawdź internet i spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-md px-6">
          <Link
            href={adresSerwisu("/")}
            className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] mb-6"
          >
            <ArrowLeft size={14} aria-hidden="true" /> Strona główna
          </Link>

          <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 md:p-8">
            {sent ? (
              <div className="text-center py-4">
                <div className="inline-flex w-14 h-14 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
                  <CheckCircle2 className="text-[var(--color-brand-primary)]" size={28} aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-bold mb-2 font-display">Sprawdź skrzynkę</h1>
                <p className="text-sm text-[var(--color-text-secondary)] mb-2">
                  Wysłaliśmy odsyłacz zakładający konto na{" "}
                  <span className="font-semibold text-[var(--color-text-primary)]">{email}</span>.
                  Konto powstaje po jego kliknięciu — dopiero wtedy jest aktywne.
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mb-6">
                  Odsyłacz jest ważny 24 godziny i można go użyć tylko raz.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setEmail("");
                  }}
                  className="text-sm text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)] underline"
                >
                  Wpisz inny adres
                </button>
              </div>
            ) : (
              <>
                <div className="inline-flex w-12 h-12 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
                  <UserPlus className="text-[var(--color-brand-primary)]" size={22} aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-bold mb-2 font-display">{kancelaria ? "Załóż konto kancelarii" : "Załóż bezpłatne konto"}</h1>
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  {kancelaria
                    ? "Najpierw zakładasz bezpłatne konto — po potwierdzeniu adresu wybierzesz plan Kancelaria (1 GB przestrzeni, 40 zapytań tygodniowo do wyszukiwarki z asystentem bazy LEX). "
                    : "Konto daje własny panel: zamówienia, analizy i pisma w jednym miejscu, przestrzeń na pliki 20 MB i repozytorium bazy Danaco LEX. "}
                  Konto jest bezpłatne i nie wymaga hasła — wystarczy adres e-mail, na który wyślemy odsyłacz.
                </p>

                {fraza && (
                  <div className="flex items-start gap-2 mb-6 rounded-[var(--radius-card)] border border-[var(--color-brand-gold)]/35 bg-[var(--color-brand-50)] px-4 py-3">
                    <Search size={15} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      Po potwierdzeniu adresu wrócisz do wyników dla frazy{" "}
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        „{fraza}”
                      </span>
                      . Nie musisz wpisywać jej drugi raz.
                    </p>
                  </div>
                )}

                <form onSubmit={obsluzWyslanie} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="rejestracja-email" className="block text-sm font-medium mb-2">
                      Adres email
                    </label>
                    <input
                      id="rejestracja-email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jan.kowalski@email.pl"
                      autoComplete="email"
                      required
                      aria-describedby={pokazBraki && !emailPoprawny ? "rejestracja-email-blad" : undefined}
                      className="w-full px-4 py-3 rounded-[var(--radius-input)] border border-[var(--color-border-default)] text-sm bg-[var(--color-bg-surface)] focus:outline-none focus:border-[var(--color-brand-primary)]"
                    />
                    {pokazBraki && !emailPoprawny && (
                      <p id="rejestracja-email-blad" className="text-sm text-[var(--color-error)] mt-2">
                        Podaj poprawny adres e-mail.
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="flex items-start gap-3 text-sm text-[var(--color-text-secondary)]">
                      <input
                        type="checkbox"
                        name="regulamin"
                        checked={regulamin}
                        onChange={(e) => setRegulamin(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-brand-primary)]"
                      />
                      <span>
                        Akceptuję{" "}
                        <Link href="/regulamin" className="text-[var(--color-text-link)] underline">
                          regulamin serwisu
                        </Link>
                        .
                      </span>
                    </label>
                    <label className="flex items-start gap-3 text-sm text-[var(--color-text-secondary)]">
                      <input
                        type="checkbox"
                        name="dane"
                        checked={dane}
                        onChange={(e) => setDane(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-brand-primary)]"
                      />
                      <span>
                        Zapoznałem się z{" "}
                        <Link href="/polityka-prywatnosci" className="text-[var(--color-text-link)] underline">
                          polityką prywatności
                        </Link>{" "}
                        i wiem, jak przetwarzamy mój adres e-mail.
                      </span>
                    </label>
                    {pokazBraki && !zgodyPoprawne && (
                      <p className="text-sm text-[var(--color-error)]">
                        Do założenia konta potrzebujemy obu zgód.
                      </p>
                    )}
                  </div>

                  {error && <p role="alert" className="text-sm text-[var(--color-error)]">{error}</p>}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Wysyłam...
                      </>
                    ) : (
                      "Załóż konto"
                    )}
                  </button>
                </form>

                <p className="text-xs text-[var(--color-text-muted)] mt-6 text-center">
                  Masz już konto?{" "}
                  <Link
                    href={adresLogowania}
                    className="text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)] underline"
                  >
                    Zaloguj się
                  </Link>
                </p>
              </>
            )}
          </div>

          <p className="text-xs text-[var(--color-text-muted)] text-center mt-6">
            Konto jest bezpłatne i nie zobowiązuje do zamówienia analizy. Zakładamy je bez hasła —
            odsyłacz wygasa po 24 godzinach i można go użyć tylko raz.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
