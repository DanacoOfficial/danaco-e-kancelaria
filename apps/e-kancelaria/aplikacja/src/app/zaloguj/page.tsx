// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Mail, CheckCircle2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useSciezkaPowrotu } from "@/hooks/useSciezkaPowrotu";
import { adresSerwisu } from "@/lib/strefa-klienta";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export default function ZalogujPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailValid = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);

  // Sciezka powrotu przychodzi w adresie i idzie z odsylaczem logowania, zeby
  // klient wrocil tam, gdzie zaczynal — np. do wyszukiwarki bazy.
  const powrot = useSciezkaPowrotu();

  // Sciezka powrotu idzie dalej na rejestracje, zeby fraza wpisana przed
  // logowaniem przetrwala takze wybor „nie mam jeszcze konta".
  const adresRejestracji = powrot
    ? `/rejestracja?powrot=${encodeURIComponent(powrot)}`
    : "/rejestracja";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailValid || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${WORKER_URL}/auth/request-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          purpose: "login",
          ...(powrot ? { powrot } : {}),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Nie udało się wysłać linku. Spróbuj ponownie.");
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
            <ArrowLeft size={14} /> Strona główna
          </Link>

          <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 md:p-8">
            {sent ? (
              <div className="text-center py-4">
                <div className="inline-flex w-14 h-14 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
                  <CheckCircle2 className="text-[var(--color-brand-primary)]" size={28} />
                </div>
                <h1 className="text-2xl font-bold mb-2 font-display">Sprawdź skrzynkę</h1>
                <p className="text-sm text-[var(--color-text-secondary)] mb-2">
                  Jeśli adres{" "}
                  <span className="font-semibold text-[var(--color-text-primary)]">{email}</span>{" "}
                  jest powiązany z kontem, wysłaliśmy na niego link do logowania.
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mb-6">
                  Link jest ważny 30 minut i można go użyć tylko raz. Nie ma wiadomości? Konto
                  powstaje przy pierwszym zamówieniu albo przez{" "}
                  <Link href={adresRejestracji} className="underline">rejestrację</Link>.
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
                  <Mail className="text-[var(--color-brand-primary)]" size={22} />
                </div>
                <h1 className="text-2xl font-bold mb-2 font-display">Zaloguj się</h1>
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Wyślemy Ci link logowania na email. Bez hasła, bez formularzy.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-sm font-medium mb-2">
                      Adres email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jan.kowalski@email.pl"
                      autoComplete="email"
                      required
                      className="w-full px-4 py-3 rounded-[var(--radius-input)] border border-[var(--color-border-default)] text-sm bg-[var(--color-bg-surface)] focus:outline-none focus:border-[var(--color-brand-primary)]"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-sm text-[var(--color-error)]">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={!emailValid || loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Wysyłam...
                      </>
                    ) : (
                      "Wyślij link logowania"
                    )}
                  </button>
                </form>

                <p className="text-xs text-[var(--color-text-muted)] mt-6 text-center">
                  Nie masz jeszcze konta?{" "}
                  <Link
                    href={adresRejestracji}
                    className="text-[var(--color-text-link)] hover:text-[var(--color-text-link-hover)] underline"
                  >
                    Załóż bezpłatne konto
                  </Link>{" "}
                  — bez opłat i bez zamówienia.
                </p>
              </>
            )}
          </div>

          <p className="text-xs text-[var(--color-text-muted)] text-center mt-6">
            Logujemy się bez hasła dla bezpieczeństwa — link wygasa po 30 minutach i można go użyć
            tylko raz.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
