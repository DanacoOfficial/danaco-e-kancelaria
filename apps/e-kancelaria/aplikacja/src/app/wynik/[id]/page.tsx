// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useCallback, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import DiagnosticProgress from "@/components/result/DiagnosticProgress";
import AnalysisLayers from "@/components/result/AnalysisLayers";
import FindingCard from "@/components/result/FindingCard";
import ActionCard from "@/components/result/ActionCard";
import RulingsTable from "@/components/result/RulingsTable";
import MapaSprawy from "@/components/result/MapaSprawy";
import DanePismaPanel from "@/components/result/DanePismaPanel";
import type { DanePisma as DanePismaKlienta } from "@/lib/dane-pisma";
import type { AnalysisResult, Pismo } from "@/types";
import Przycisk from "@/components/ui/Przycisk";
import { przekazStanSprawy } from "@/lib/google-ads";
import {
  adresPonowieniaPlatnosci, adresTerminuKonsultacji, komunikatPlatnosci, komunikatStanuKoncowego,
  ODSTEP_ROZLICZANIA_MS, PROG_BRAKU_PLATNOSCI_MS, type KomunikatPlatnosci,
} from "./stan-sprawy";
import { PREMIUM_PLAN } from "@/data/plans";
import { kluczPakietuSprawy, pakietMaPismo, zakonczSzkic } from "@/app/zgloszenie/szkic-sprawy";
import { brakiZakresu, opisBrakow } from "./braki-zakresu";
import { adresStrefy } from "@/lib/strefa-klienta";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";
const POLL_INTERVAL = 4000; // 4 sekundy przez pierwsze 2 minuty
const POLL_INTERVAL_DLUGI = 10_000; // potem co 10 sekund
const PROG_DLUGIEGO_ODPYTYWANIA_MS = 2 * 60 * 1000;
// Zwykły czas analizy: data/czas-realizacji.ts; dłuższe oczekiwanie kończy się komunikatem o wysyłce e-mailem.
const BRAK_SPRAWY_PO_MS = 45 * 1000; // tyle czekamy na pojawienie się sprawy w bazie, zanim uznamy numer za nieistniejący
const MAX_WAIT_MS = 35 * 60 * 1000; // pełny pipeline plugin Danaco Core CRS; równe progowi monitor Workera

interface WorkerMeta {
  legalDataDate?: string;       // "2026-04-17"
  generatedAt?: string;
  hasRag?: boolean;
  confidence?: "low" | "medium" | "high";
  confidenceNote?: string;
  /** Zakres zamówionego pakietu z engine; `braki` to elementy, których wynik nie zawiera. */
  pakiet?: { plan?: string; braki?: unknown };
}

interface WorkerResult {
  findings?: AnalysisResult["findings"];
  action?: AnalysisResult["action"];
  layers?: AnalysisResult["layers"];
  rulings?: AnalysisResult["rulings"];
  pismo?: AnalysisResult["pismo"];
  mapa_sprawy?: AnalysisResult["mapaSprawy"];
  karta_kontrolna?: AnalysisResult["kartaKontrolna"];
  error?: string;
  raw?: string;
  _meta?: WorkerMeta;
}

interface WorkerResponse {
  status: string;
  result?: WorkerResult;
  /** Pakiet sprawy, jeśli Worker go podaje; inaczej strona bierze go z sessionStorage kreatora. */
  plan?: string | null;
  /** Stan płatności: oczekuje | nieudana | do_wyjasnienia (brak pola: nie dotyczy). */
  platnosc?: string | null;
  /** Dane stron podane przez klienta (z PESEL) — tylko właściciel wyniku je dostaje. */
  danePisma?: DanePismaKlienta | null;
  error?: string;
}

function tryParseRaw(raw: string): WorkerResult | null {
  try {
    // Czasem raw zawiera cały obiekt odpowiedzi AI — wyciągnij JSON
    const cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      if (parsed.findings || parsed.action) return parsed as WorkerResult;
    }
  } catch { /* ignore */ }
  return null;
}

type StanDokumentu = "gotowy" | "brak" | "blad" | "przygotowuje";
interface StanDokumentow { raport: StanDokumentu; pismo: StanDokumentu }

function tokenSprawy(sessionId: string): string | null {
  try { return sessionStorage.getItem(`lexai_token_${sessionId}`); } catch { return null; }
}

// PDF raportu i pisma wydaje serwer (generator dokumentów) po tokenie sprawy albo sesji właściciela.
function adresDokumentu(trasa: "pismo" | "raport" | "dokumenty", sessionId: string): string {
  const q = new URLSearchParams({ id: sessionId });
  const token = tokenSprawy(sessionId);
  if (token) q.set("token", token);
  return `/api/${trasa}?${q.toString()}`;
}

async function zapiszPlik(res: Response, domyslnaNazwa: string): Promise<void> {
  const blob = await res.blob();
  const nazwa = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] || domyslnaNazwa;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nazwa;
  // Firefox pobiera tylko z odsyłacza w dokumencie, a adres zwolniony od razu po click() bywa jeszcze nieodczytany.
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const bezSubskrypcji = () => () => undefined;

function pakietZPamieci(sessionId: string): string | null {
  try { return sessionStorage.getItem(kluczPakietuSprawy(sessionId)); } catch { return null; }
}

function opisStanu(stan: StanDokumentu | undefined): string | null {
  if (stan === "przygotowuje") return "Przygotowuję plik PDF…";
  if (stan === "gotowy") return "PDF gotowy do pobrania";
  return null;
}

function buildAnalysisResult(sessionId: string, r: WorkerResult): AnalysisResult {
  // Jeśli wynik to {raw: "..."} — spróbuj sparsować
  let data = r;
  if (r.raw && !r.findings && !r.action) {
    const parsed = tryParseRaw(r.raw);
    if (parsed) data = parsed;
  }

  const steps = [
    { label: "Sprawdzam formalności", completed: true },
    { label: "Analizuję czynności", completed: true },
    { label: "Przeglądam dowody", completed: true },
    { label: "Weryfikuję ustalenia", completed: true },
  ];

  return {
    id: sessionId,
    status: "completed",
    diagnosticSteps: steps,
    findings: Array.isArray(data.findings) ? data.findings : [],
    meta: data._meta ? {
      legalDataDate: data._meta.legalDataDate,
      generatedAt: data._meta.generatedAt,
      hasRag: data._meta.hasRag,
      confidence: data._meta.confidence,
      confidenceNote: data._meta.confidenceNote,
    } : undefined,
    action: data.action && typeof data.action.title === "string" && typeof data.action.description === "string" ? data.action : {
      title: "Analiza zakończona",
      description: typeof data.raw === "string" && data.raw.length < 500 && !data.raw.startsWith("{")
        ? data.raw
        : "Wynik analizy został przygotowany.",
    },
    layers: Array.isArray(data.layers) ? data.layers : [],
    rulings: Array.isArray(data.rulings) ? data.rulings : [],
    pismo: data.pismo && typeof data.pismo === "object" ? data.pismo : null,
    mapaSprawy: data.mapa_sprawy ?? null,
    kartaKontrolna: data.karta_kontrolna ?? null,
  };
}

function PismoSection({ pismo, sessionId, stan }: { pismo: Pismo; sessionId: string; stan?: StanDokumentu }) {
  const [pobieranie, setPobieranie] = useState(false);
  const [bladPobierania, setBladPobierania] = useState<string | null>(null);

  // Pismo wydajemy wyłącznie jako PDF ze składu generatora; nieudane pobranie ponawia skład po stronie serwera.
  const pobierz = async () => {
    setPobieranie(true);
    setBladPobierania(null);
    try {
      const res = await fetch(adresDokumentu("pismo", sessionId), { credentials: "include" });
      if (!res.ok) throw new Error(`Serwer odpowiedział ${res.status}`);
      await zapiszPlik(res, "pismo.pdf");
    } catch {
      setBladPobierania("Nie udało się przygotować pliku. Spróbuj ponownie za chwilę.");
    } finally {
      setPobieranie(false);
    }
  };

  return (
    <div className="mb-8 bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border-2 border-[var(--color-brand-primary)] p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-brand-primary)] mb-1">
            Pismo procesowe
          </p>
          <h3 className="text-lg font-bold">
            {pismo.rodzaj}
          </h3>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <Przycisk
              rozmiar="duzy"
              onClick={pobierz}
              disabled={pobieranie}
              aria-label="Pobierz pismo procesowe w formacie PDF"
            >
              {pobieranie ? "Przygotowuję…" : "↓ Pobierz PDF"}
            </Przycisk>
          </div>
          {opisStanu(stan) && <p className="text-xs text-[var(--color-text-muted)]">{opisStanu(stan)}</p>}
          {bladPobierania && (
            <p role="alert" className="text-xs text-[var(--color-error)]">{bladPobierania}</p>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
            Żądanie / Petitum
          </p>
          <div className="bg-[var(--color-bg-page)] rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap border border-[var(--color-border-subtle)]">
            {pismo.petitum}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
            Uzasadnienie
          </p>
          <div className="bg-[var(--color-bg-page)] rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap border border-[var(--color-border-subtle)] max-h-80 overflow-y-auto">
            {pismo.uzasadnienie}
          </div>
        </div>
      </div>
    </div>
  );
}

function RaportPdf({ sessionId, stan }: { sessionId: string; stan?: StanDokumentu }) {
  const [pobieranie, setPobieranie] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);

  // Raport składa serwer z wyniku pobranego z Workera tym samym tokenem co ta strona.
  const pobierz = async () => {
    setPobieranie(true);
    setBlad(null);
    try {
      const res = await fetch(adresDokumentu("raport", sessionId), { credentials: "include" });
      if (!res.ok) throw new Error(`Serwer odpowiedział ${res.status}`);
      await zapiszPlik(res, "raport_analizy.pdf");
    } catch {
      setBlad("Nie udało się przygotować raportu. Spróbuj ponownie za chwilę.");
    } finally {
      setPobieranie(false);
    }
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-2">
      <Przycisk
        odmiana="kontur"
        onClick={() => void pobierz()}
        disabled={pobieranie}
        aria-label="Pobierz raport analizy w formacie PDF"
      >
        {pobieranie ? "Przygotowuję…" : "↓ Pobierz raport PDF"}
      </Przycisk>
      {opisStanu(stan) && <p className="text-xs text-[var(--color-text-muted)]">{opisStanu(stan)}</p>}
      {blad && <p role="alert" className="text-xs text-[var(--color-error)]">{blad}</p>}
    </div>
  );
}

export default function WynikPage() {
  const params = useParams<{ id: string }>();
  const sessionId = params?.id ?? "";

  const [status, setStatus] = useState<"loading" | "analyzing" | "completed" | "error">("loading");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [danePisma, setDanePisma] = useState<DanePismaKlienta | null>(null);
  const [braki, setBraki] = useState<string[]>([]);
  const [planWorkera, setPlanWorkera] = useState<string | null>(null);
  // Krok „Generuję pismo procesowe” tylko w pakietach z pismem; pakiet nieznany — pełna lista kroków.
  const planZPamieci = useSyncExternalStore(bezSubskrypcji, () => pakietZPamieci(sessionId), () => null);
  const zPismem = pakietMaPismo(planWorkera ?? planZPamieci) ?? true;
  const [komunikatPlatnosciSprawy, setKomunikatPlatnosciSprawy] = useState<KomunikatPlatnosci | null>(null);
  const [tokenWidoczny, setTokenWidoczny] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // „logowanie”: wynik gotowy, ale ta przeglądarka nie ma tokenu ani sesji właściciela.
  const [rodzajBledu, setRodzajBledu] = useState<"ogolny" | "logowanie">("ogolny");
  const fokusNaBledzie = useCallback((el: HTMLHeadingElement | null) => el?.focus(), []);
  const [animDone, setAnimDone] = useState(false);

  // Zmiana licznika (przycisk „Spróbuj ponownie”) restartuje odpytywanie.
  const [proba, setProba] = useState(0);

  // Po zakończeniu analizy serwer od razu składa PDF raportu i pisma; przyciski działają
  // także bez tego kroku (skład przy pobraniu), więc błąd przygotowania niczego nie blokuje.
  const [stanDokumentow, setStanDokumentow] = useState<StanDokumentow | null>(null);
  useEffect(() => {
    if (status !== "completed" || !sessionId) return;
    let anulowano = false;
    const nieudane: StanDokumentow = { raport: "blad", pismo: "blad" };
    fetch(adresDokumentu("dokumenty", sessionId), { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<StanDokumentow>) : nieudane))
      .then((stan) => { if (!anulowano) setStanDokumentow(stan); })
      .catch(() => { if (!anulowano) setStanDokumentow(nieudane); });
    return () => { anulowano = true; };
  }, [status, sessionId]);
  const stanWidoczny: StanDokumentow | null = status === "completed"
    ? stanDokumentow ?? { raport: "przygotowuje", pismo: "przygotowuje" }
    : null;

  // Po zapisie danych stron PDF-y składają się od nowa (klucz pamięci obejmuje te dane).
  const przygotujPonownie = useCallback((dane: DanePismaKlienta | null) => {
    setDanePisma(dane);
    setStanDokumentow({ raport: "przygotowuje", pismo: "przygotowuje" });
    fetch(adresDokumentu("dokumenty", sessionId), { credentials: "include" })
      .then((r) => (r.ok ? (r.json() as Promise<StanDokumentow>) : { raport: "blad", pismo: "blad" } as StanDokumentow))
      .then(setStanDokumentow)
      .catch(() => setStanDokumentow({ raport: "blad", pismo: "blad" }));
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    let anulowano = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const startedAt = Date.now();

    const odstep = (elapsed: number) =>
      elapsed > PROG_DLUGIEGO_ODPYTYWANIA_MS ? POLL_INTERVAL_DLUGI : POLL_INTERVAL;

    async function odpytaj() {
      const elapsed = Date.now() - startedAt;

      try {
        // Pobierz access token z sessionStorage (zapisany przy tworzeniu sprawy)
        let token: string | null = null;
        try {
          token = sessionStorage.getItem(`lexai_token_${sessionId}`);
          // Odsylacz z wiadomosci o gotowym wyniku niesie token w adresie —
          // klient otwiera wynik z poczty, nie z tej samej karty przegladarki.
          if (!token) {
            const zAdresu = new URLSearchParams(window.location.search).get("token");
            if (zAdresu && /^[A-Za-z0-9_-]{16,128}$/.test(zAdresu)) {
              token = zAdresu;
              sessionStorage.setItem(`lexai_token_${sessionId}`, zAdresu);
              window.history.replaceState(null, "", window.location.pathname);
            }
          }
        } catch { /* ignore */ }

        setTokenWidoczny(token);
        const url = `${WORKER_URL}/cases/${sessionId}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
        // Bez tokenu w tej przegladarce liczy sie sesja wlasciciela — Worker
        // uznaje ja od 02.09.2026, wiec wynik otwiera sie takze na innym urzadzeniu.
        const res = await fetch(url, { credentials: "include" });
        if (anulowano) return;

        // 400: adres nie jest numerem sprawy — ponawianie nic nie zmieni.
        if (res.status === 400) {
          setRodzajBledu("ogolny");
          setErrorMsg("Adres wyniku jest nieprawidłowy. Sprawdź odsyłacz z wiadomości e-mail albo zaloguj się i otwórz sprawę w panelu.");
          setStatus("error");
          return;
        }

        // 404: sprawa powstaje przed płatnością, więc po krótkim zapasie (opóźnienie bazy) numeru po prostu nie ma.
        if (res.status === 404) {
          if (elapsed > BRAK_SPRAWY_PO_MS) {
            setRodzajBledu("ogolny");
            setErrorMsg("Nie znaleziono sprawy o tym numerze. Sprawdź adres strony albo napisz do nas: support@e-kancelaria.app");
            setStatus("error");
            return;
          }
          setStatus("analyzing");
          timer = setTimeout(() => void odpytaj(), odstep(elapsed));
          return;
        }

        // 401/403: wynik jest gotowy, ale ta przeglądarka nie ma do niego dostępu.
        // Ponawianie nic nie zmieni — klient musi otworzyć odsyłacz z maila albo się zalogować.
        if (res.status === 401 || res.status === 403) {
          setRodzajBledu("logowanie");
          setErrorMsg(res.status === 403
            ? "Odsyłacz do wyniku jest nieprawidłowy albo nieaktualny."
            : "Wynik jest gotowy, ale ta przeglądarka nie ma do niego dostępu.");
          setStatus("error");
          return;
        }

        // 429: limit odpytywania — czekamy tyle, ile wskazał serwer.
        if (res.status === 429) {
          const czekaj = Number(res.headers.get("Retry-After"));
          const ms = Number.isFinite(czekaj) && czekaj > 0 ? Math.min(czekaj, 120) * 1000 : POLL_INTERVAL_DLUGI;
          setStatus("analyzing");
          timer = setTimeout(() => void odpytaj(), ms);
          return;
        }

        if (!res.ok) {
          throw new Error(`Błąd serwera: ${res.status}`);
        }

        const data: WorkerResponse = await res.json();
        if (anulowano) return;
        przekazStanSprawy(sessionId, data.status, data.plan);
        if (data.plan) setPlanWorkera(data.plan);
        // Opłacona sprawa kończy szkic kreatora: kolejne wejście do zgłoszenia nie wznowi tej sprawy.
        if (data.status !== "pending") {
          try { zakonczSzkic(sessionStorage, sessionId); } catch { /* magazyn niedostępny */ }
        }

        // Sukces — mamy wynik
        if (data.status === "completed" && data.result) {
          setResult(buildAnalysisResult(sessionId, data.result));
          setBraki(brakiZakresu(data.result._meta?.pakiet?.braki));
          setDanePisma(data.danePisma ?? null);
          setStatus("completed");
          return;
        }

        const koncowy = komunikatStanuKoncowego(data.status);
        if (koncowy) {
          setRodzajBledu("ogolny");
          setErrorMsg(koncowy);
          setStatus("error");
          return;
        }

        // Płatność: rozliczana (czekamy bez limitu), nieudana / niepotwierdzona (stop z komunikatem).
        const platnosc = komunikatPlatnosci(data.status, data.platnosc, elapsed > PROG_BRAKU_PLATNOSCI_MS);
        setKomunikatPlatnosciSprawy(platnosc);
        if (platnosc?.rodzaj === "czeka") {
          setStatus("analyzing");
          timer = setTimeout(() => void odpytaj(), ODSTEP_ROZLICZANIA_MS);
          return;
        }
        if (platnosc) {
          setStatus("analyzing"); // bez dalszego odpytywania: spinner zastępuje komunikat
          return;
        }

        // Błąd z Workera
        if (data.status === "error") {
          setRodzajBledu("ogolny");
          setErrorMsg(data.error ?? "Analiza zakończona błędem.");
          setStatus("error");
          return;
        }

        // Wciąż analizuje (status: analyzing / paid / pending)
        if (elapsed > MAX_WAIT_MS) {
          setRodzajBledu("ogolny");
          setErrorMsg("Analiza trwa dłużej niż zwykle. Gdy wynik będzie gotowy, wyślemy go e-mailem — możesz zamknąć tę stronę.");
          setStatus("error");
          return;
        }

        setStatus("analyzing");
        timer = setTimeout(() => void odpytaj(), odstep(elapsed));
      } catch {
        if (anulowano) return;
        if (elapsed > MAX_WAIT_MS) {
          setRodzajBledu("ogolny");
          setErrorMsg("Nie udało się pobrać wyników. Spróbuj odświeżyć stronę.");
          setStatus("error");
        } else {
          timer = setTimeout(() => void odpytaj(), odstep(elapsed));
        }
      }
    }

    void odpytaj();
    return () => {
      anulowano = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId, proba]);

  const handleProgressComplete = useCallback(() => {
    setAnimDone(true);
  }, []);

  const terminKonsultacji = adresTerminuKonsultacji(planWorkera ?? planZPamieci, sessionId, tokenWidoczny, PREMIUM_PLAN.id);
  const showResults = status === "completed" && animDone;

  return (
    <>
      <Navbar />
      <main
        id="main-content"
        className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16"
      >
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          {status === "error" ? (
            <div className="max-w-md mx-auto py-16 text-center">
              {/* Nagłówek i komunikat jako alert z fokusem: czytnik ekranu ogłasza błąd od razu. */}
              <h1
                ref={fokusNaBledzie}
                tabIndex={-1}
                className="text-2xl font-bold mb-4 font-display outline-none"
              >
                Nie udało się wyświetlić wyniku
              </h1>
              <p role="alert" className="text-[var(--color-error)] font-medium mb-4">
                {errorMsg ?? "Wystąpił błąd podczas analizy."}
              </p>
              {rodzajBledu === "logowanie" ? (
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Otwórz odsyłacz z wiadomości „Twoja analiza jest gotowa” albo zaloguj się adresem
                  e-mail podanym przy zamówieniu — wynik jest też w sekcji „Moje sprawy”.
                  {" "}Otwórz link z e-maila z potwierdzeniem zamówienia – działa w każdej przeglądarce.
                </p>
              ) : (
                <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                  Jeśli analiza została opłacona, Twoje zgłoszenie jest bezpieczne. Spróbuj odświeżyć stronę
                  lub napisz do nas — pomożemy.
                </p>
              )}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                {rodzajBledu === "logowanie" && (
                  <Link
                    href={adresStrefy(`/zaloguj?powrot=${encodeURIComponent(`/wynik/${sessionId}`)}`)}
                    className="px-6 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-medium"
                  >
                    Zaloguj się
                  </Link>
                )}
                <button
                  onClick={() => { setStatus("loading"); setProba((n) => n + 1); }}
                  className="px-6 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-medium"
                >
                  Spróbuj ponownie
                </button>
                <a
                  href="mailto:support@e-kancelaria.app"
                  className="px-6 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium hover:bg-[var(--color-bg-surface-2)] transition-colors"
                >
                  Napisz do nas
                </a>
              </div>
            </div>
          ) : komunikatPlatnosciSprawy && komunikatPlatnosciSprawy.rodzaj !== "czeka" ? (
            <div className="max-w-md mx-auto py-16 text-center">
              <h1 className="text-2xl font-bold mb-4 font-display">Płatność za zgłoszenie</h1>
              <p role="alert" className="text-[var(--color-text-primary)] font-medium mb-6">
                {komunikatPlatnosciSprawy.tekst}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                {komunikatPlatnosciSprawy.rodzaj === "ponow" && (
                  <Link
                    href={adresPonowieniaPlatnosci(planWorkera ?? planZPamieci)}
                    className="px-6 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-medium"
                  >
                    {komunikatPlatnosciSprawy.przycisk}
                  </Link>
                )}
                <a
                  href="mailto:support@e-kancelaria.app"
                  className="px-6 py-2.5 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium hover:bg-[var(--color-bg-surface-2)] transition-colors"
                >
                  Napisz do nas
                </a>
              </div>
            </div>
          ) : !showResults ? (
            // Bez aria-atomic na całym bloku: licznik sekund w środku powodował odczyt co sekundę.
            <div className="max-w-md mx-auto py-16" aria-busy={status !== "completed"}>
              {/* role="status" na samym h1 odbierał mu rolę nagłówka (axe: strona bez h1). */}
              <div role="status">
                <h1 className="text-2xl font-bold mb-8 text-center font-display">
                  Analizujemy Twoją sprawę...
                </h1>
              </div>
              {komunikatPlatnosciSprawy?.rodzaj === "czeka" && (
                <p role="status" className="mb-6 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-2)] px-4 py-3 text-sm">
                  {komunikatPlatnosciSprawy.tekst}
                </p>
              )}
              {terminKonsultacji && (
                <div className="mb-6 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
                  <p className="text-sm font-semibold mb-1">Wybierz termin konsultacji</p>
                  <p className="text-sm text-[var(--color-text-secondary)] mb-3">
                    Zaproponuj terminy rozmowy z ekspertem – nie musisz czekać na koniec analizy.
                  </p>
                  <Link href={terminKonsultacji} className="inline-block px-5 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-medium">
                    Wybierz termin konsultacji
                  </Link>
                </div>
              )}
              <DiagnosticProgress
                onComplete={handleProgressComplete}
                isCompleted={status === "completed"}
                zPismem={zPismem}
              />
            </div>
          ) : (
            <div className="animate-fade-in">
              <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <h1 className="text-2xl md:text-3xl font-bold font-display">
                  Wynik analizy
                </h1>
                <RaportPdf sessionId={sessionId} stan={stanWidoczny?.raport} />
              </div>

              {result && (
                <>
                  {/* Confidence warning — gdy AI sygnalizuje niską pewność */}
                  {result.meta?.confidence === "low" && result.meta.confidenceNote && (
                    <div
                      className="mb-6 p-4 rounded-xl border-2"
                      style={{
                        background: "rgba(174,138,56,0.06)",
                        borderColor: "rgba(174,138,56,0.3)",
                      }}
                    >
                      <p className="text-sm font-semibold mb-1" style={{ color: "var(--color-brand-gold-ink)" }}>
                        ⚠ Ograniczona pewność analizy
                      </p>
                      <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        {result.meta.confidenceNote}
                      </p>
                    </div>
                  )}

                  {/* Wynik niepełny względem pakietu (ARCH-01): klient widzi braki zamiast pozoru kompletności. */}
                  {braki.length > 0 && (
                    <div role="alert" className="mb-6 p-4 rounded-xl border-2 border-[var(--color-error)]/40 bg-[var(--color-error)]/5">
                      <p className="text-sm font-semibold mb-1 text-[var(--color-error)]">
                        Wynik nie obejmuje całego zakresu zamówionego pakietu
                      </p>
                      <p className="text-sm text-[var(--color-text-secondary)]">
                        Brakuje: {opisBrakow(braki)}. Napisz na support@e-kancelaria.app z numerem sprawy
                        {" "}{sessionId.slice(0, 8)} — uzupełnimy wynik albo zwrócimy różnicę.
                      </p>
                    </div>
                  )}

                  {/* Rekomendacja */}
                  <div className="mb-8">
                    <ActionCard action={result.action} result={result} />
                  </div>

                  {/* Warstwy analizy */}
                  {result.layers.length > 0 && (
                    <AnalysisLayers layers={result.layers} />
                  )}

                  {/* Ustalenia */}
                  {result.findings.length > 0 && (
                    <div className="mb-8">
                      <h3
                        className="text-lg font-semibold mb-4 font-display"
                      >
                        Ustalenia
                      </h3>
                      <div className="space-y-4">
                        {result.findings.map((f, i) => (
                          <FindingCard key={`${f.number}-${i}`} finding={f} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Orzecznictwo */}
                  {result.rulings.length > 0 && (
                    <div className="mb-8 bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
                      <RulingsTable rulings={result.rulings} />
                    </div>
                  )}

                  <MapaSprawy mapa={result.mapaSprawy} karta={result.kartaKontrolna} />

                  {/* Pismo procesowe */}
                  {result.pismo && (
                    <DanePismaPanel
                      key={JSON.stringify(danePisma)}
                      sessionId={sessionId}
                      token={tokenSprawy(sessionId)}
                      zapisane={danePisma}
                      onZapisano={przygotujPonownie}
                    />
                  )}
                  {result.pismo && <PismoSection pismo={result.pismo} sessionId={sessionId} stan={stanWidoczny?.pismo} />}

                  {/* Co dalej — następne kroki */}
                  <div className="mt-8 mb-8 p-6 rounded-[var(--radius-card)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                    <h3 className="text-lg font-bold mb-4 font-display">Co dalej?</h3>
                    <ol className="space-y-3 text-sm">
                      <li className="flex gap-3">
                        <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] flex items-center justify-center text-xs font-bold">1</span>
                        <span className="text-[var(--color-text-secondary)]">Przeczytaj analizę uważnie — zwróć uwagę na terminy i rekomendowany krok.</span>
                      </li>
                      {result.pismo && (
                        <li className="flex gap-3">
                          <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] flex items-center justify-center text-xs font-bold">2</span>
                          <span className="text-[var(--color-text-secondary)]">Pobierz pismo procesowe — wydrukuj, podpisz, złóż w sądzie do wskazanego terminu.</span>
                        </li>
                      )}
                      <li className="flex gap-3">
                        <span className="shrink-0 w-6 h-6 rounded-full bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)] flex items-center justify-center text-xs font-bold">{result.pismo ? "3" : "2"}</span>
                        <span className="text-[var(--color-text-secondary)]">
                          Masz pytania do wyników? Napisz na{" "}
                          <a
                            href="mailto:support@e-kancelaria.app"
                            className="text-[var(--color-brand-primary)] hover:underline font-medium"
                          >
                            support@e-kancelaria.app
                          </a>
                          .
                        </span>
                      </li>
                    </ol>
                  </div>

                  {/* Disclaimer + metadane */}
                  <div className="mt-6 p-4 rounded-lg bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)] leading-relaxed">
                    {result.meta?.legalDataDate && (
                      <p>
                        Analiza oparta na stanie prawnym na dzień{" "}
                        <strong className="text-[var(--color-text-secondary)]">
                          {result.meta.legalDataDate}
                        </strong>
                        . Baza zawiera przepisy z ISAP (sejm.gov.pl) oraz orzecznictwo z Portalu Orzeczeń (orzeczenia.ms.gov.pl).
                      </p>
                    )}
                  </div>

                  {/* Nowa sprawa */}
                  <div className="mt-12 pt-8 border-t border-[var(--color-border-subtle)] text-center">
                    <Link
                      href="/zgloszenie"
                      onClick={() => { try { zakonczSzkic(sessionStorage); } catch { /* magazyn niedostępny */ } }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-medium hover:bg-[var(--color-bg-surface-2)] transition-colors"
                    >
                      Zgłoś nową sprawę
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
