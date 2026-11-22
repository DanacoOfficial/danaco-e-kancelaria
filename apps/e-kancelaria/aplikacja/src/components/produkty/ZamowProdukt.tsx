// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import ZgodyZamowienia from "@/components/form/ZgodyZamowienia";
import { ROZSZERZENIA_PLIKOW_ZGLOSZENIA, wybierzPlikiZgloszenia } from "@/components/form/pliki-zgloszenia";
import { przekazPlatnoscZamowienia } from "@/lib/google-ads";
import { ZGODY_POCZATKOWE, zgodyDoZapisu, zgodyKompletne, type ZgodyFormularza } from "@/lib/zgody";
import { DopisekNetto } from "@/components/ui/CenaNetto";
import { czyPoprawnyEmail } from "./email-zamowienia";
import RozbicieVat from "@/components/ui/RozbicieVat";
import {
  GRUPY_PRODUKTOW, KATEGORIE_ZAMOWIEN, WORKER_URL, formatKwoty, okresPlatnosci, opisCenyNetto, pobierzOferte, type OfertaProduktu,
} from "@/lib/produkty";

interface Zamowienie {
  zamowienieId: string;
  token: string;
  kwotaGr: number;
  /** Cena netto zamówienia; kwotaGr to kwota brutto do zapłaty. */
  kwotaNettoGr?: number | null;
  waluta: "pln" | "eur";
  rabat: "early-access" | null;
  caseId?: string;
  caseToken?: string;
}

interface Props {
  produktId: string;
  /** Napis na przycisku otwierającym formularz zamówienia. */
  etykieta: string;
  /** Kolor akcentu przycisku (domyślnie kolor marki). */
  akcent?: string;
  className?: string;
  /** Dla tła ciemnego: przycisk w odmianie konturowej. */
  kontur?: boolean;
  /** Dopisuje cenę z oferty do napisu na przycisku (np. abonament B2B, którego cena nie jest wpisana na stronie). */
  pokazCene?: boolean;
  /** Co pokazać, gdy zakup tego produktu nie jest włączony (po wczytaniu oferty). */
  zamiast?: ReactNode;
  /** Adres zalogowanego konta: plan konta i kredyty kupuje się z konta, bez wpisywania adresu. */
  emailKonta?: string;
}

const POLE = "mt-1 w-full rounded-xl border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3 text-sm text-[var(--color-text-primary)]";

/**
 * Zakup produktu z automatyczną ścieżką: formularz (adres, dane produktu, zgody z art. 38 pkt 13 upk),
 * podsumowanie z kwotą z Workera i przejście do płatności Stripe. Gdy zakup nie jest włączony
 * (strona nie podaje ceny i nikt jej nie ustawił), komponent nic nie wyświetla.
 */
/** Cena do napisu przed podsumowaniem: netto; netto, VAT i brutto pokazuje podsumowanie zamówienia. */
function opisCeny(o: OfertaProduktu, kwotaGr: number, waluta: "pln" | "eur"): string {
  if (o.cenaNettoGr) return opisCenyNetto(o.cenaNettoGr, waluta, o.okresMiesiecy);
  return `${formatKwoty(kwotaGr, waluta)}${o.rodzaj === "abonament" ? ` / ${okresPlatnosci(o.okresMiesiecy)}` : ""}`;
}

export default function ZamowProdukt({ produktId, etykieta, akcent = "var(--color-brand-primary)", className = "", kontur = false, pokazCene = false, zamiast = null, emailKonta }: Props) {
  const grupa = GRUPY_PRODUKTOW[produktId];
  const idOkna = useId();
  const [oferta, setOferta] = useState<OfertaProduktu | null | undefined>(undefined);
  const [otwarte, setOtwarte] = useState(false);
  const [email, setEmail] = useState(emailKonta ?? "");
  const [firma, setFirma] = useState("");
  const [nip, setNip] = useState("");
  const [kategoria, setKategoria] = useState("");
  const [opis, setOpis] = useState("");
  const [pliki, setPliki] = useState<File[]>([]);
  const [zgody, setZgody] = useState<ZgodyFormularza>(ZGODY_POCZATKOWE);
  const [zamowienie, setZamowienie] = useState<Zamowienie | null>(null);
  const [ostrzezenie, setOstrzezenie] = useState<string | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [trwa, setTrwa] = useState(false);
  const pierwszePole = useRef<HTMLInputElement>(null);
  const przyciskOtwierajacyRef = useRef<HTMLButtonElement>(null);
  const oknoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let aktywny = true;
    pobierzOferte()
      .then((o) => { if (aktywny) setOferta(o[produktId] ?? null); })
      .catch(() => { if (aktywny) setOferta(null); });
    return () => { aktywny = false; };
  }, [produktId]);

  const zamknij = useCallback(() => setOtwarte(false), []);
  useEffect(() => {
    if (!otwarte) return;
    // Okno modalne: Escape zamyka, Tab krąży po elementach okna, tło się nie przewija,
    // a po zamknięciu fokus wraca na przycisk, który otworzył okno (WCAG 2.4.3).
    const naKlawisz = (e: KeyboardEvent) => {
      if (e.key === "Escape") { zamknij(); return; }
      if (e.key !== "Tab" || !oknoRef.current) return;
      const elementy = oknoRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (elementy.length === 0) return;
      const pierwszy = elementy[0];
      const ostatni = elementy[elementy.length - 1];
      if (e.shiftKey && document.activeElement === pierwszy) { e.preventDefault(); ostatni.focus(); }
      else if (!e.shiftKey && document.activeElement === ostatni) { e.preventDefault(); pierwszy.focus(); }
    };
    document.addEventListener("keydown", naKlawisz);
    const poprzedniOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const przycisk = przyciskOtwierajacyRef.current;
    pierwszePole.current?.focus();
    return () => {
      document.removeEventListener("keydown", naKlawisz);
      document.body.style.overflow = poprzedniOverflow;
      przycisk?.focus();
    };
  }, [otwarte, zamknij]);

  // Powrót z kasy przyciskiem „wstecz” przeglądarki przywraca stronę z pamięci podręcznej (bfcache)
  // z przyciskiem „Zapłać” wiecznie w stanie oczekiwania; wtedy zdejmujemy stan oczekiwania.
  useEffect(() => {
    const przywrocono = (e: PageTransitionEvent) => { if (e.persisted) setTrwa(false); };
    window.addEventListener("pageshow", przywrocono);
    return () => window.removeEventListener("pageshow", przywrocono);
  }, []);

  // Ładowanie oferty: nieaktywny przycisk ze szkieletem zamiast pustego miejsca (bez skoku układu po wczytaniu).
  if (grupa && oferta === undefined) {
    return (
      <button
        type="button"
        disabled
        aria-busy="true"
        className={`block w-full text-center px-5 py-3 rounded-[var(--radius-button)] font-semibold text-sm opacity-60 cursor-wait animate-pulse bg-[var(--color-bg-surface-2)] text-[var(--color-text-muted)] ${className}`}
      >
        {etykieta}
      </button>
    );
  }
  if (!grupa || !oferta?.dostepny) return <>{zamiast}</>;

  const wymagaSprawy = grupa === "vip";
  const zKonta = !!oferta.wymagaKonta;
  if (zKonta && !emailKonta) return <>{zamiast}</>;
  const poprawny = czyPoprawnyEmail(email.trim()) && zgodyKompletne(zgody)
    && (grupa !== "b2b" || firma.trim().length >= 2)
    && (!wymagaSprawy || (kategoria !== "" && opis.trim().length >= 40));

  const zloz = async () => {
    setTrwa(true);
    setBlad(null);
    setOstrzezenie(null);
    try {
      const res = await fetch(`${WORKER_URL}/produkty/zamow`, {
        method: "POST",
        // Plan konta i kredyty: Worker bierze adres i konto z ciasteczka sesji.
        credentials: zKonta ? "include" : "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produkt: produktId, email: email.trim(), zgody: zgodyDoZapisu(zgody),
          dane: { ...(grupa === "b2b" ? { firma, nip } : {}), ...(wymagaSprawy ? { kategoria, opis } : {}) },
        }),
      });
      const d = (await res.json().catch(() => ({}))) as Partial<Zamowienie> & { error?: string };
      if (!res.ok || !d.zamowienieId || !d.token) throw new Error(d.error || "Nie udało się przyjąć zamówienia.");
      if (pliki.length && !(d.caseId && d.caseToken)) {
        setOstrzezenie(`Nie udało się dołączyć ${pliki.length} plików do zamówienia. Możesz je wysłać na support@e-kancelaria.app.`);
      } else if (d.caseId && d.caseToken && pliki.length) {
        let nieudane = 0;
        for (const plik of pliki) {
          const fd = new FormData();
          fd.append("file", plik);
          fd.append("caseId", d.caseId);
          fd.append("accessToken", d.caseToken);
          const w = await fetch(`${WORKER_URL}/files`, { method: "POST", body: fd }).catch(() => null);
          if (!w?.ok) nieudane++;
        }
        if (nieudane) setOstrzezenie(`Nie udało się przesłać ${nieudane} z ${pliki.length} plików. Możesz je wysłać na support@e-kancelaria.app.`);
      }
      setZamowienie(d as Zamowienie);
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia. Spróbuj ponownie.");
    } finally {
      setTrwa(false);
    }
  };

  const zaplac = async () => {
    if (!zamowienie) return;
    setTrwa(true);
    setBlad(null);
    try {
      const res = await fetch("/api/stripe/produkt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zamowienieId: zamowienie.zamowienieId, token: zamowienie.token }),
      });
      const d = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!d.url) throw new Error(d.error || "Nie udało się utworzyć sesji płatności.");
      // Wartość konwersji Ads i GA4 to kwota netto (VAT nie jest przychodem).
      przekazPlatnoscZamowienia(zamowienie.zamowienieId, produktId, zamowienie.kwotaNettoGr ?? zamowienie.kwotaGr, zamowienie.waluta);
      window.location.href = d.url;
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia. Spróbuj ponownie.");
      setTrwa(false);
    }
  };

  const przyciskOtwierajacy = kontur
    ? { background: "transparent", color: akcent, border: `1px solid ${akcent}` }
    : { background: akcent, color: "var(--color-text-on-brand)", border: "none" };

  return (
    <>
      <button
        ref={przyciskOtwierajacyRef}
        type="button"
        onClick={() => setOtwarte(true)}
        aria-haspopup="dialog"
        aria-expanded={otwarte}
        className={`block w-full text-center px-5 py-3 rounded-[var(--radius-button)] font-semibold text-sm transition-opacity hover:opacity-90 ${className}`}
        style={przyciskOtwierajacy}
      >
        {etykieta}
        {pokazCene && oferta.kwotaGr !== null && ` — ${oferta.cenaNettoGr ? opisCeny(oferta, oferta.kwotaGr, oferta.waluta) : `${formatKwoty(oferta.kwotaGr, oferta.waluta)}${oferta.rodzaj === "abonament" ? (oferta.okresMiesiecy === 12 ? " / rok" : " / mies.") : ""}`}`}
      </button>

      {/* Okno trafia do body: przodek z transform (np. karta „Najczęściej wybierany” ze scale) czyni z `fixed` położenie względem karty. */}
      {otwarte && createPortal(
        <div data-czat-ukryj data-czat-omija className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) zamknij(); }}>
          {/* z-[70]: nad otwartym panelem czatu (--z-czat-panel 63), pod powiadomieniami (--z-toast 80); dvh: widoczny obszar telefonu z paskiem adresu. */}
          <div
            ref={oknoRef}
            role="dialog" aria-modal="true" aria-labelledby={`${idOkna}-t`}
            className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl bg-[var(--color-bg-surface)] p-6 text-left text-[var(--color-text-primary)] shadow-2xl"
          >
            <button type="button" onClick={zamknij} aria-label="Zamknij" className="absolute top-3 right-3 p-2 rounded-lg hover:bg-[var(--color-bg-surface-2)]">
              <X size={18} />
            </button>
            <h2 id={`${idOkna}-t`} className="text-xl font-bold font-display pr-8">{oferta.nazwa}</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              {oferta.cenaNettoGr
                ? <>{formatKwoty(oferta.cenaNettoGr, oferta.waluta)}{oferta.rodzaj === "abonament" ? ` / ${okresPlatnosci(oferta.okresMiesiecy)}` : ""}<DopisekNetto /></>
                : oferta.kwotaGr !== null && opisCeny(oferta, oferta.kwotaGr, oferta.waluta)}
            </p>

            {!zamowienie ? (
              <div className="space-y-4">
                {zKonta ? (
                  <p className="text-sm text-[var(--color-text-secondary)]">Zakup dla konta <strong>{emailKonta}</strong>.</p>
                ) : (
                  <label className="block text-sm font-medium">
                    Adres e-mail
                    <input ref={pierwszePole} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={POLE} />
                  </label>
                )}
                {grupa === "b2b" && (
                  <>
                    <label className="block text-sm font-medium">
                      Nazwa kancelarii lub firmy
                      <input type="text" value={firma} onChange={(e) => setFirma(e.target.value)} maxLength={200} autoComplete="organization" className={POLE} />
                    </label>
                    <label className="block text-sm font-medium">
                      NIP (opcjonalnie, do faktury)
                      <input type="text" inputMode="numeric" value={nip} onChange={(e) => setNip(e.target.value)} maxLength={20} className={POLE} />
                    </label>
                  </>
                )}
                {wymagaSprawy && (
                  <>
                    <label className="block text-sm font-medium">
                      Rodzaj sprawy
                      <select value={kategoria} onChange={(e) => setKategoria(e.target.value)} className={POLE}>
                        <option value="">Wybierz…</option>
                        {KATEGORIE_ZAMOWIEN.map((k) => <option key={k.id} value={k.id}>{k.etykieta}</option>)}
                      </select>
                    </label>
                    <label className="block text-sm font-medium">
                      Opis sprawy
                      <textarea value={opis} onChange={(e) => setOpis(e.target.value)} rows={6} maxLength={8000} className={POLE}
                        placeholder="Strony, żądania, dowody, etap postępowania, terminy (co najmniej 40 znaków)." />
                    </label>
                    <label className="block text-sm font-medium">
                      Dokumenty (opcjonalnie)
                      <input type="file" multiple accept={ROZSZERZENIA_PLIKOW_ZGLOSZENIA} className="mt-1 block text-sm"
                        onChange={(e) => {
                          // Te same limity co w Workerze (format i 20 MB na plik).
                          const { przyjete, bledy } = wybierzPlikiZgloszenia([], Array.from(e.target.files ?? []));
                          setPliki(przyjete);
                          setOstrzezenie(bledy.length ? `Pominięto: ${bledy.join(" · ")}` : null);
                        }} />
                    </label>
                  </>
                )}
                {ostrzezenie && <p role="alert" className="text-sm text-amber-800">{ostrzezenie}</p>}
                <ZgodyZamowienia zgody={zgody} onZmiana={(k, v) => setZgody((p) => ({ ...p, [k]: v }))} przedmiot={zKonta ? "konto" : "analiza"} />
                {!poprawny && (
                  <p id={`${idOkna}-braki`} className="text-xs text-[var(--color-text-muted)]">
                    Aby przejść dalej, podaj adres e-mail{grupa === "b2b" ? ", nazwę kancelarii lub firmy" : ""}
                    {wymagaSprawy ? ", rodzaj sprawy i opis (co najmniej 40 znaków)" : ""} oraz zaznacz wymagane zgody.
                  </p>
                )}
                <button type="button" onClick={zloz} disabled={trwa || !poprawny} aria-describedby={!poprawny ? `${idOkna}-braki` : undefined}
                  className="w-full px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold disabled:opacity-60">
                  {trwa ? <><Loader2 size={16} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Zapisuję zamówienie…</span></> : "Dalej do podsumowania"}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-2)] p-4 text-sm space-y-1">
                  <p><span className="text-[var(--color-text-muted)]">Produkt:</span> <strong>{oferta.nazwa}</strong></p>
                  <p><span className="text-[var(--color-text-muted)]">Adres:</span> {email.trim()}</p>
                  {zamowienie.kwotaNettoGr ? (
                    <RozbicieVat nettoGr={zamowienie.kwotaNettoGr} waluta={zamowienie.waluta} className="pt-1" />
                  ) : (
                    <p>
                      <span className="text-[var(--color-text-muted)]">Do zapłaty:</span>{" "}
                      <strong>{formatKwoty(zamowienie.kwotaGr, zamowienie.waluta)}</strong>
                    </p>
                  )}
                  {zamowienie.rabat === "early-access" && <p className="text-xs">Cena wcześniejszego dostępu: −40% na pierwszą sesję.</p>}
                  {oferta.rodzaj === "abonament" && (
                    <p className="text-xs text-[var(--color-text-muted)]">Kwota płatna {oferta.okresMiesiecy === 12 ? "co rok" : "co miesiąc"}; abonament odnawia się automatycznie. Zrezygnujesz z niego w panelu konta; działa wtedy do końca opłaconego okresu.</p>
                  )}
                </div>
                {ostrzezenie && <p role="alert" className="text-sm text-amber-800">{ostrzezenie}</p>}
                <button type="button" onClick={zaplac} disabled={trwa}
                  className="w-full px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold disabled:opacity-60">
                  {trwa ? <><Loader2 size={16} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Przekierowuję do płatności…</span></> : `Zapłać ${formatKwoty(zamowienie.kwotaGr, zamowienie.waluta)}`}
                </button>
                <p className="text-xs text-[var(--color-text-muted)] text-center">Płatność obsługuje Stripe. Potwierdzenie z oświadczeniami wyślemy e-mailem.</p>
              </div>
            )}
            {blad && <p role="alert" className="mt-4 text-sm text-red-700">{blad}</p>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
