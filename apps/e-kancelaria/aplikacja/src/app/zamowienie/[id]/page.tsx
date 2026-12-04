// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { WORKER_URL, formatKwoty } from "@/lib/produkty";
import { STAWKA_VAT_PROC, kwotaZGroszami } from "@/lib/vat";
import { przekazStanZamowienia } from "@/lib/google-ads";
import { adresStrefy } from "@/lib/strefa-klienta";

interface StanZamowienia {
  id: string;
  produkt: { id: string; nazwa: string; rodzaj?: string; grupa?: string; okresMiesiecy?: number };
  status: string;
  kwotaGr: number;
  /** Cena netto; null przy zamówieniu sprzed doliczania VAT. */
  kwotaNettoGr?: number | null;
  waluta: "pln" | "eur";
  rabat: string | null;
  abonament?: { status: string; limit: number | null } | null;
  lexarena?: { sesji_limit: number; rund_limit: number; dostep_do: number } | null;
  vip?: { caseId: string | null; caseToken: string | null; terminDo: number | null };
}

const ODPYTYWANIE_MS = 3000;
const LIMIT_OCZEKIWANIA_MS = 5 * 60 * 1000;
const ODPYTYWANIE_RZADKIE_MS = 15_000;

export default function ZamowieniePage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Zamowienie />
    </Suspense>
  );
}

/** Stan zamówienia po płatności: czeka na potwierdzenie Stripe, potem pokazuje dostęp do kupionego produktu. */
function Zamowienie() {
  const { id } = useParams<{ id: string }>();
  const parametry = useSearchParams();
  const token = parametry?.get("token") ?? "";
  const anulowano = parametry?.get("anulowano") === "1";
  const [stan, setStan] = useState<StanZamowienia | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [przeterminowane, setPrzeterminowane] = useState(false);
  const [przekierowanie, setPrzekierowanie] = useState(false);

  useEffect(() => {
    if (!id || !token) return;
    let aktywny = true;
    const start = Date.now();
    let zegar: ReturnType<typeof setTimeout>;
    const odczytaj = async () => {
      try {
        const res = await fetch(`${WORKER_URL}/produkty/zamowienie/${id}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
        if (!res.ok) throw new Error(res.status === 404 ? "Nie znaleziono zamówienia." : "Nie udało się odczytać zamówienia.");
        const d = (await res.json()) as StanZamowienia;
        if (!aktywny) return;
        setStan(d);
        przekazStanZamowienia(d.id || id, d.status, d.produkt?.id ?? "", d.kwotaNettoGr ?? d.kwotaGr, d.waluta);
        // Komunikat obiecuje odświeżenie po zaksięgowaniu, więc po limicie i po anulowaniu
        // odpytywanie trwa dalej rzadziej, zamiast się kończyć.
        if (d.status === "oczekuje") {
          const poLimicie = Date.now() - start > LIMIT_OCZEKIWANIA_MS;
          if (poLimicie) setPrzeterminowane(true);
          zegar = setTimeout(odczytaj, poLimicie || anulowano ? ODPYTYWANIE_RZADKIE_MS : ODPYTYWANIE_MS);
        }
      } catch (e) {
        if (aktywny) setBlad(e instanceof Error ? e.message : "Błąd połączenia.");
      }
    };
    odczytaj();
    return () => { aktywny = false; clearTimeout(zegar); };
  }, [id, token, anulowano]);

  const wrocDoPlatnosci = async () => {
    setPrzekierowanie(true);
    setBlad(null);
    try {
      const res = await fetch("/api/stripe/produkt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ zamowienieId: id, token }) });
      const d = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!d.url) throw new Error(d.error || "Nie udało się utworzyć sesji płatności.");
      window.location.href = d.url;
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia.");
      setPrzekierowanie(false);
    }
  };

  const oplacone = stan?.status === "oplacone";
  const grupa = stan?.produkt.grupa;
  const tokenParam = `?token=${encodeURIComponent(token)}`;

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-narrow)] px-6">
          <h1 className="text-3xl font-bold mb-2 font-display">Zamówienie</h1>
          {stan && (
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">
              {stan.produkt.nazwa} · {formatKwoty(stan.kwotaGr, stan.waluta)}{stan.produkt.rodzaj === "abonament" ? (stan.produkt.okresMiesiecy === 12 ? " / rok" : " / miesiąc") : ""}
              {stan.kwotaNettoGr
                ? ` brutto (cena netto ${kwotaZGroszami(stan.kwotaNettoGr, stan.waluta)} + VAT ${STAWKA_VAT_PROC}% ${kwotaZGroszami(stan.kwotaGr - stan.kwotaNettoGr, stan.waluta)})`
                : ""}
            </p>
          )}

          {blad && (
            <div>
              <p role="alert" className="text-sm text-red-700">{blad}</p>
              {!stan && <Link href="/cennik" className="mt-3 inline-flex text-sm underline text-[var(--color-text-link)]">Wróć do cennika</Link>}
            </div>
          )}
          {!token && <p role="alert" className="text-sm text-red-700">Odsyłacz jest niekompletny. Użyj odsyłacza z wiadomości o zamówieniu.</p>}
          {!stan && !blad && token && <p className="text-sm text-[var(--color-text-muted)]"><Loader2 size={14} className="inline animate-spin mr-2" />Wczytuję zamówienie…</p>}

          {stan && !oplacone && stan.status === "oczekuje" && !przeterminowane && !anulowano && (
            <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <p className="text-sm"><Loader2 size={14} className="inline animate-spin mr-2" />Czekamy na potwierdzenie płatności od operatora płatności. Zwykle trwa to kilka sekund.</p>
            </div>
          )}
          {stan && stan.status === "oczekuje" && (anulowano || przeterminowane) && (
            <div data-czat-omija className="rounded-[var(--radius-card)] border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
              <p className="flex items-start gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0" />
                {anulowano ? "Płatność nie została dokończona." : "Nie widzimy jeszcze potwierdzenia płatności."} Jeśli płatność przeszła, ta strona odświeży się po jej zaksięgowaniu, a potwierdzenie przyjdzie e-mailem. W razie wątpliwości napisz na support@e-kancelaria.app.
              </p>
              <button type="button" onClick={wrocDoPlatnosci} disabled={przekierowanie}
                className="mt-4 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold disabled:opacity-60">
                {przekierowanie ? <><Loader2 size={14} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Przekierowuję do płatności…</span></> : "Wróć do płatności"}
              </button>
            </div>
          )}
          {stan && stan.status === "nieudane" && (
            <p role="alert" className="text-sm text-red-700">Płatność nie powiodła się. Wróć do <Link href="/cennik" className="underline">cennika</Link> i spróbuj ponownie.</p>
          )}
          {stan && (stan.status === "zwrocone" || stan.status === "spor") && (
            <p className="text-sm text-[var(--color-text-secondary)]">Płatność za to zamówienie została zwrócona albo jest kwestionowana. Szczegóły: support@e-kancelaria.app.</p>
          )}

          {oplacone && stan && (
            <div data-czat-omija className="rounded-[var(--radius-card)] border border-[var(--color-brand-primary)]/30 bg-[var(--color-bg-surface)] p-6 space-y-4">
              <p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={18} className="text-[var(--color-brand-primary)]" />Płatność przyjęta. Potwierdzenie wysłaliśmy e-mailem.</p>

              {grupa === "lexarena" && (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Masz dostęp do symulatora rozprawy{stan.lexarena ? ` do ${new Date(stan.lexarena.dostep_do).toLocaleDateString("pl-PL")}` : ""}. Sesję rozpoczynasz opisem sprawy.
                  </p>
                  <Link href={`/lexarena/dostep/${stan.id}${tokenParam}`} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">
                    Otwórz symulator LexArena
                  </Link>
                </>
              )}
              {grupa === "b2b" && (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Kredyty pakietu {stan.produkt.nazwa} zostały dopisane do Twojego konta. W panelu konta, w sekcji „Konto B2B”, zlecasz analizy i pisma, widzisz saldo kredytów i tworzysz klucze REST API.
                  </p>
                  <Link href={adresStrefy("/panel")} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">Przejdź do panelu</Link>
                </>
              )}
              {grupa === "rodzinny" && (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Abonament jest aktywny{stan.abonament?.limit != null ? ` (do ${stan.abonament.limit} analiz miesięcznie)` : " (bez limitu liczby analiz)"}. Zaloguj się na adres z zamówienia: w panelu konta, w zakładce „Abonament”, zakładasz analizy i zarządzasz abonamentem.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Link href={adresStrefy("/panel")} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">Przejdź do panelu</Link>
                    <Link href={adresStrefy("/zaloguj")} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] font-semibold text-sm">Zaloguj się</Link>
                  </div>
                </>
              )}
              {grupa === "konto" && (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Plan {stan.produkt.nazwa} jest aktywny na Twoim koncie: większa przestrzeń na pliki i tygodniowy limit zapytań do wyszukiwarki z asystentem bazy LEX.
                  </p>
                  <Link href={adresStrefy("/panel/plan")} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">Przejdź do panelu konta</Link>
                </>
              )}
              {grupa === "kredyty" && (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)]">Zakup został dopisany do Twojego konta. Wykorzystasz go w wyszukiwarce z asystentem bazy LEX.</p>
                  <div className="flex flex-wrap gap-3">
                    <Link href={adresStrefy("/panel/baza-lex")} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm">Otwórz DanacoLex</Link>
                    <Link href={adresStrefy("/panel/plan")} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] font-semibold text-sm">Saldo i plany</Link>
                  </div>
                </>
              )}
              {grupa === "vip" && (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)]">Analiza indywidualna VIP ruszyła. Czas realizacji: do 72 godzin od zapłaty. Wynik przyślemy e-mailem.</p>
                  {stan.vip?.caseId && (
                    <Link href={`/wynik/${stan.vip.caseId}${stan.vip.caseToken ? `?token=${encodeURIComponent(stan.vip.caseToken)}` : ""}`} className="inline-flex px-5 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] font-semibold text-sm">Status analizy</Link>
                  )}
                </>
              )}
            </div>
          )}
          {stan && oplacone && grupa === "rodzinny" && (
            <p className="mt-4 text-xs text-[var(--color-text-muted)]">
              Nie masz jeszcze hasła — logowanie działa przez odsyłacz wysyłany e-mailem na stronie <Link href={adresStrefy("/zaloguj")} className="underline">Zaloguj się</Link>.
            </p>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
