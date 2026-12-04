// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useMemo, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Shield, RotateCcw, Clock as ClockIcon } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WizardProgress from "@/components/form/WizardProgress";
import StepCategory from "@/components/form/StepCategory";
import StepSubtype from "@/components/form/StepSubtype";
import StepQuestions from "@/components/form/StepQuestions";
import StepUpload from "@/components/form/StepUpload";
import StepSummary from "@/components/form/StepSummary";
import CheckoutDetails, { emailValid, missingConsents } from "@/components/form/CheckoutDetails";
import StepCart, { type CartState } from "@/components/form/StepCart";
import FreePreview from "@/components/form/FreePreview";
import DanePisma from "@/components/form/DanePisma";
import { trackFunnel } from "@/lib/analytics";
import { zapamietajKoszyk } from "@/lib/google-ads";
import { bruttoZNetto, kwotaZGroszami } from "@/lib/vat";
import RozbicieVat from "@/components/ui/RozbicieVat";
import { kategoriaZAdresu, podtypZAdresu } from "@/lib/kategoria-zgloszenia";
import { METODY_PLATNOSCI_PASEK } from "@/data/metody-platnosci";
import { CZAS_KONSULTACJI, KROTKO_CZAS_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";
import { PREMIUM_PLAN } from "@/data/plans";
import { categories, questions as questionsData, subtypes } from "@/data/categories";
import { useCaseContext } from "@/context/CaseContext";
import { PARAMETR_KOSZYKA, koszykStartowy, pakietStartowy } from "@/components/case/koszyk-do-kreatora";
import { wybierzPlikiZgloszenia } from "@/components/form/pliki-zgloszenia";
import { ZGODY_POCZATKOWE, zgodyDoZapisu, type ZgodyFormularza } from "@/lib/zgody";
import { decyzjaSprawy, kluczEmailuSprawy, normalizujEmail, type ZapisanaSprawa } from "@/lib/sprawa-kreatora";
import { nazwaZamowienia } from "@/lib/pricing";
import {
  KLUCZ_STANU_FORMULARZA, KLUCZ_SPRAWY, kluczPakietuSprawy, kluczTresciSprawy, liczbaPlikowOdcisku, odciskTresci, odciskZPlikamiSprawy,
  trescBezZmian,
} from "./szkic-sprawy";
import { kategoriaSprawy, krokStartowy } from "./kroki-kreatora";
import PanelNawigacja from "@/components/konto/PanelNawigacja";
import WyborPlikowKonta from "@/components/konto/WyborPlikowKonta";
import { zadanieKonta, type PozycjaPrzestrzeni } from "@/lib/konto";
import {
  danePismaDoWyslania, formularzBezPesel, formularzPusty, PUSTY_FORMULARZ_DANYCH_PISMA, walidujFormularzDanychPisma,
  type FormularzDanePisma, type PoleDanychPisma,
} from "@/lib/dane-pisma";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";
const FORM_STORAGE_KEY = KLUCZ_STANU_FORMULARZA;
const FORM_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const ABANDONMENT_TIMEOUT_MS = 60 * 1000; // wyślij webhook po 60s bez aktywności

interface UploadedFile {
  file: File;
  description: string;
}

interface PersistedFormState {
  step?: number;
  categoryId?: string | null;
  subtypeId?: string | null;
  answers?: Record<string, string>;
  email?: string;
  consents?: Partial<ZgodyFormularza>;
  cartPlanId?: string;
  cartAddons?: string[];
  // Dane do pisma bez PESEL: numer nie trafia do pamięci przeglądarki.
  danePisma?: Partial<Omit<FormularzDanePisma, "pesel">>;
  savedAt?: number;
}

// Kreator bez blokad (polecenie Danaco Official 27.10.2026): 0 kategoria (pomijana przy ?topic=), 1 „Dodatkowe
// informacje (zalecane)” do pominięcia jednym przyciskiem, 2 płatność: pakiet (domyślnie zaznaczony), e-mail, zgody.
// Przyciski główne są zawsze aktywne; zakup blokują tylko e-mail i zgody wymagane prawem (walidacja miękka).
const STEP_LABELS = ["Sprawa", "Dodatkowe informacje", "Płatność"];
const TOTAL_STEPS = 3;

// Load persisted state z sessionStorage (24h TTL)
function loadPersisted(): PersistedFormState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(FORM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedFormState;
    if (!parsed.savedAt || Date.now() - parsed.savedAt > FORM_TTL_MS) {
      sessionStorage.removeItem(FORM_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function loadStoredCase(): ZapisanaSprawa {
  if (typeof window === "undefined") return { caseId: null, accessToken: null, email: null };
  try {
    const caseId = sessionStorage.getItem(KLUCZ_SPRAWY);
    return {
      caseId,
      accessToken: caseId ? sessionStorage.getItem(`lexai_token_${caseId}`) : null,
      email: caseId ? sessionStorage.getItem(kluczEmailuSprawy(caseId)) : null,
    };
  } catch {
    return { caseId: null, accessToken: null, email: null };
  }
}

/** Jedyny podtyp kategorii — wtedy kreator wybiera go sam, bez pytania. */
function soleSubtype(categoryId: string | null): string | null {
  const subs = categoryId ? subtypes[categoryId] || [] : [];
  return subs.length === 1 ? subs[0].id : null;
}

/** Zlecenie analizy z panelu konta: adres konta i pliki z przestrzeni konta do dołączenia. */
export interface KontoKreatora {
  email: string;
  pliki: PozycjaPrzestrzeni[];
}

/**
 * `children`: treść strony pod formularzem, w `main` przed stopką. Granica Suspense obejmuje wyłącznie interaktywny
 * kreator (`useSearchParams` wyłącza jego render po stronie serwera); nawigacja, `children` (H1, wstęp, opis kroków,
 * FAQ) i stopka są poza nią, więc trafiają do HTML serwera i widzi je robot.
 */
export default function Kreator({ konto, children }: { konto?: KontoKreatora; children?: React.ReactNode } = {}) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <Suspense fallback={<div className="min-h-dvh" />}>
          <ZgloszeniePage konto={konto} />
        </Suspense>
        {children}
      </main>
      <Footer />
    </>
  );
}

function ZgloszeniePage({ konto }: { konto?: KontoKreatora }) {
  const searchParams = useSearchParams();
  const caseDraft = useCaseContext();
  const znacznikKoszyka = searchParams?.get(PARAMETR_KOSZYKA) ?? null;

  // Kreator renderuje się tylko w przeglądarce (useSearchParams na stronie statycznej),
  // więc odczyt sessionStorage w inicjalizatorze nie grozi rozjazdem hydratacji.
  const [persisted] = useState(loadPersisted);
  const [storedCase] = useState(loadStoredCase);
  // Powrót z kasy Stripe: dokumenty wysłane do zapisanej sprawy nie wracają do listy plików formularza.
  const [plikiZapisanejSprawy] = useState(() => {
    try {
      return storedCase.caseId ? liczbaPlikowOdcisku(sessionStorage.getItem(kluczTresciSprawy(storedCase.caseId))) : 0;
    } catch {
      return 0;
    }
  });
  const [plikiNieruszone, setPlikiNieruszone] = useState(true);
  const plikiZSprawy = plikiZapisanejSprawy > 0 && plikiNieruszone;
  const platnoscPrzerwana = searchParams?.get("cancelled") === "true";

  // Pakiet: „Twoja sprawa” (przycisk „Złóż sprawę”), jawne ?pakiet= z cennika, zapis sesji, domyślnie "pro".
  const adresDodatki = searchParams?.getAll("addon") ?? [];
  const [koszykPoczatkowy] = useState(() => {
    const planId = pakietStartowy({
      koszyk: znacznikKoszyka ? caseDraft.plan.id : null,
      adres: searchParams?.get("pakiet"),
      zapisany: persisted?.cartPlanId,
    });
    const dodatki = znacznikKoszyka
      ? caseDraft.selectedAddons.map((addon) => addon.id)
      : adresDodatki.length ? adresDodatki : persisted?.cartAddons ?? [];
    return koszykStartowy(planId, dodatki);
  });
  const [plikiKoszyka] = useState(() =>
    znacznikKoszyka ? wybierzPlikiZgloszenia([], caseDraft.files.map(({ file }) => file)) : { przyjete: [], bledy: [] },
  );

  // Kategoria z ?topic= albo ?category= (np. /zgloszenie?topic=rozwod&podtyp=alimenty ze stron tematów i porad).
  const initialCategoryId = kategoriaZAdresu(searchParams?.get("topic"), searchParams?.get("category"));
  const initialSubtypeId = podtypZAdresu(initialCategoryId, searchParams?.get("podtyp"));

  // Wejście z odsyłacza do innego tematu (np. ?topic=rozwod) niż zapisany w tej karcie szkic: adres wygrywa tylko wtedy,
  // gdy szkic jest jeszcze bez odpowiedzi (krok 0) — przepada wtedy sam wybór kategorii. Szkic z wpisanymi odpowiedziami
  // zostaje (odświeżenie strony z tym samym adresem nie może kasować pracy klienta). E-mail i zgody zostają zawsze.
  const szkicBezOdpowiedzi = !persisted?.step && Object.values(persisted?.answers ?? {}).every((v) => !v?.trim());
  const szkicInnegoTematu = !!initialCategoryId && !!persisted?.categoryId && persisted.categoryId !== initialCategoryId && szkicBezOdpowiedzi;
  const szkicSprawy = szkicInnegoTematu ? null : persisted;
  // Wejście ze strony tematu (?topic=) pomija wybór kategorii i otwiera od razu pytania tej kategorii.
  const initialStep = krokStartowy(szkicSprawy?.step, initialCategoryId, TOTAL_STEPS);

  const [step, setStep] = useState(initialStep);
  // Po zmianie kroku widok wraca na początek formularza; inaczej klient zostawał przy stopce (przycisk „Dalej” był na dole).
  const poczatekFormularza = useRef<HTMLDivElement>(null);
  const poprzedniKrok = useRef(initialStep);
  useEffect(() => {
    if (poprzedniKrok.current === step) return;
    poprzedniKrok.current = step;
    poczatekFormularza.current?.scrollIntoView({ block: "start" });
  }, [step]);
  const [categoryId, setCategoryId] = useState<string | null>(szkicSprawy?.categoryId ?? initialCategoryId);
  const [subtypeId, setSubtypeId] = useState<string | null>(
    () => szkicSprawy?.subtypeId
      ?? (szkicSprawy?.categoryId ? null : initialSubtypeId)
      ?? (initialStep <= 1 ? soleSubtype(szkicSprawy?.categoryId ?? initialCategoryId) : null),
  );
  const [answers, setAnswers] = useState<Record<string, string>>(szkicSprawy?.answers ?? {});
  const [files, setFiles] = useState<UploadedFile[]>(() => plikiKoszyka.przyjete.map((file) => ({ file, description: "" })));
  const [email, setEmail] = useState(konto?.email ?? (znacznikKoszyka && caseDraft.email ? caseDraft.email : persisted?.email ?? ""));
  // Pliki z przestrzeni konta wybrane do zlecenia; serwer kopiuje je do sprawy po jej zapisaniu.
  const [plikiKonta, setPlikiKonta] = useState<string[]>([]);
  const dolaczonePlikiKonta = useRef(new Map<string, Set<string>>());
  const [consents, setConsents] = useState<ZgodyFormularza>({ ...ZGODY_POCZATKOWE, ...persisted?.consents });
  const [danePisma, setDanePisma] = useState<FormularzDanePisma>({ ...PUSTY_FORMULARZ_DANYCH_PISMA, ...persisted?.danePisma, pesel: "" });
  const bledyDanychPisma = useMemo(() => walidujFormularzDanychPisma(danePisma), [danePisma]);
  // Dane do pisma są opcjonalne: z błędem nie blokują zakupu, tylko nie idą do sprawy (można je uzupełnić na stronie wyniku).
  const danePismaPoprawne = Object.keys(bledyDanychPisma).length === 0;
  const danePismaSprawy = danePismaPoprawne ? danePismaDoWyslania(danePisma) : null;
  const [danePismaOtwarte, setDanePismaOtwarte] = useState(() => !formularzPusty({ ...PUSTY_FORMULARZ_DANYCH_PISMA, ...persisted?.danePisma, pesel: "" }));
  const ostatnioWyslaneDanePisma = useRef<string | null>(null);
  const [cart, setCart] = useState<CartState>(koszykPoczatkowy);
  const [wersjaKoszyka, setWersjaKoszyka] = useState(0);
  const [uwagaKoszyka, setUwagaKoszyka] = useState<string | null>(
    plikiKoszyka.bledy.length ? `Nie dołączono części plików z „Twojej sprawy”: ${plikiKoszyka.bledy.join(" · ")}` : null,
  );

  // Kolejne „Złóż sprawę” przy otwartym kreatorze zmienia tylko adres, bez ponownego montowania:
  // koszyk z „Twojej sprawy” przejmujemy w renderze, a pliki dopisujemy do już dołączonych.
  const [przejetyKoszyk, setPrzejetyKoszyk] = useState(znacznikKoszyka);
  if (znacznikKoszyka !== przejetyKoszyk) {
    setPrzejetyKoszyk(znacznikKoszyka);
    if (znacznikKoszyka) {
      setCart(koszykStartowy(caseDraft.plan.id, caseDraft.selectedAddons.map((addon) => addon.id)));
      setWersjaKoszyka((v) => v + 1);
      const nowe = caseDraft.files.map(({ file }) => file).filter((file) => !files.some((u) => u.file === file));
      const { przyjete, bledy } = wybierzPlikiZgloszenia(files.map((u) => u.file), nowe);
      if (przyjete.length) setFiles([...files, ...przyjete.map((file) => ({ file, description: "" }))]);
      setUwagaKoszyka(bledy.length ? `Nie dołączono części plików z „Twojej sprawy”: ${bledy.join(" · ")}` : null);
      if (caseDraft.email) setEmail(caseDraft.email);
    }
  }
  // Znacznik usuwany z adresu: odświeżenie strony nie nadpisuje wyborów dokonanych już w kreatorze.
  useEffect(() => {
    if (!znacznikKoszyka) return;
    const adres = new URL(window.location.href);
    adres.searchParams.delete(PARAMETR_KOSZYKA);
    window.history.replaceState(null, "", `${adres.pathname}${adres.search}${adres.hash}`);
  }, [znacznikKoszyka]);
  const [caseId, setCaseIdState] = useState<string | null>(storedCase.caseId);
  const [caseAccessToken, setCaseAccessToken] = useState<string | null>(storedCase.accessToken);
  const [caseEmail, setCaseEmail] = useState<string | null>(storedCase.email);
  const setCaseId = (
    id: string | null, accessToken: string | null = null, emailSprawy: string | null = null, tresc: string | null = null,
  ) => {
    setCaseIdState(id);
    setCaseAccessToken(accessToken);
    setCaseEmail(emailSprawy);
    try {
      if (id) {
        sessionStorage.setItem(KLUCZ_SPRAWY, id);
        if (tresc) sessionStorage.setItem(kluczTresciSprawy(id), tresc);
        if (accessToken) sessionStorage.setItem(`lexai_token_${id}`, accessToken);
        else sessionStorage.removeItem(`lexai_token_${id}`);
        if (emailSprawy) sessionStorage.setItem(kluczEmailuSprawy(id), emailSprawy);
        else sessionStorage.removeItem(kluczEmailuSprawy(id));
      } else {
        const oldCaseId = sessionStorage.getItem(KLUCZ_SPRAWY);
        sessionStorage.removeItem(KLUCZ_SPRAWY);
        if (oldCaseId) {
          sessionStorage.removeItem(`lexai_token_${oldCaseId}`);
          sessionStorage.removeItem(kluczEmailuSprawy(oldCaseId));
          sessionStorage.removeItem(kluczTresciSprawy(oldCaseId));
        }
      }
    } catch {
      // Bieżący checkout korzysta z tokenu w stanie React; storage służy tylko do wznowienia.
    }
  };
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [showCheckoutErrors, setShowCheckoutErrors] = useState(false);

  // Powrót z kasy przyciskiem „wstecz” przeglądarki może przywrócić stronę z pamięci podręcznej (bfcache)
  // z zablokowanym przyciskiem płatności; wtedy stan oczekiwania trzeba zdjąć.
  useEffect(() => {
    const przywrocono = (e: PageTransitionEvent) => { if (e.persisted) setCheckoutLoading(false); };
    window.addEventListener("pageshow", przywrocono);
    return () => window.removeEventListener("pageshow", przywrocono);
  }, []);

  // Auto-save stanu formularza do sessionStorage (z debounce 500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const state: PersistedFormState = {
          step,
          categoryId,
          subtypeId,
          answers,
          email,
          consents,
          cartPlanId: cart.planId,
          cartAddons: cart.addons,
          danePisma: formularzBezPesel(danePisma),
          savedAt: Date.now(),
        };
        sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // sessionStorage może być niedostępny (private mode, quota exceeded)
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [step, categoryId, subtypeId, answers, email, consents, cart.planId, cart.addons, danePisma]);

  // Ostrzeżenie przed zamknięciem przeglądarki z wypełnionym formularzem
  useEffect(() => {
    const hasData = categoryId !== null || Object.keys(answers).length > 0 || email !== "" || files.length > 0 || !formularzPusty(danePisma);
    const isOnPaymentStep = step === TOTAL_STEPS - 1;
    if (!hasData || isOnPaymentStep) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [step, categoryId, answers, email, files.length, danePisma]);

  // ─── Przypomnienie o porzuconym zgłoszeniu ────────────────────────────
  // Tylko po zaznaczeniu zgody na przypomnienie; Worker wysyła je raz, po dobie.
  useEffect(() => {
    if (!emailValid(email) || !consents.przypomnienie || step >= TOTAL_STEPS - 1) return;

    const timer = setTimeout(() => {
      void fetch(`${WORKER_URL}/abandonment/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          step,
          categoryId,
          subtypeId,
          planId: cart.planId,
          zgoda: true,
        }),
      }).catch(() => { /* swallow — best-effort */ });
    }, ABANDONMENT_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [email, step, categoryId, subtypeId, cart.planId, consents.przypomnienie]);

  const currentQuestions = useMemo(() => {
    if (!subtypeId) return questionsData._default || [];
    return questionsData[subtypeId] || questionsData._default || [];
  }, [subtypeId]);

  // Po zmianie podtypu w stanie zostają odpowiedzi na pytania poprzedniego; do sprawy idą tylko te z bieżących pytań.
  const odpowiedziSprawy = useMemo(() => {
    const ids = new Set(currentQuestions.map((q) => q.id));
    return Object.fromEntries(Object.entries(answers).filter(([id]) => ids.has(id)));
  }, [answers, currentQuestions]);

  // Bez wybranej kategorii sprawa idzie jako „inne” (engine i Worker ją przyjmują) — wybór kategorii nie blokuje.
  const kategoria = kategoriaSprawy(categoryId);
  const pominietePytania = currentQuestions.filter((q) => q.required !== false && !answers[q.id]?.trim()).length;

  const [uploadWarning, setUploadWarning] = useState<string | null>(null);
  const wyslanePliki = useRef(new Set<File>());

  // Pliki idą przed przejściem do płatności: analiza startuje z webhooka płatności
  // i bierze dokumenty zapisane przy sprawie. Wysłane wcześniej nie idą drugi raz.
  const wyslijPliki = async (id: string, token: string): Promise<number> => {
    let failed = 0;
    const nieudane: Array<{ nazwa: string; blad: string }> = [];
    for (const uf of files) {
      if (wyslanePliki.current.has(uf.file)) continue;
      try {
        const fd = new FormData();
        fd.append("file", uf.file);
        fd.append("caseId", id);
        if (uf.description) fd.append("opis", uf.description.slice(0, 300));
        fd.append("accessToken", token);
        const res = await fetch(`${WORKER_URL}/files`, { method: "POST", body: fd });
        if (res.ok) wyslanePliki.current.add(uf.file);
        else {
          failed++;
          const tresc = await res.json().catch(() => ({})) as { error?: string };
          nieudane.push({ nazwa: uf.file.name, blad: tresc.error || `błąd serwera ${res.status}` });
        }
      } catch {
        failed++;
        nieudane.push({ nazwa: uf.file.name, blad: "błąd połączenia" });
      }
    }
    const doDolaczenia = konto ? plikiKonta.filter((p) => !dolaczonePlikiKonta.current.get(id)?.has(p)) : [];
    if (doDolaczenia.length) {
      try {
        const d = await zadanieKonta<{ wyniki: Array<{ id: string; ok: boolean }> }>("/konto/pliki/do-sprawy", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ caseId: id, accessToken: token, pliki: doDolaczenia }),
        });
        const dolaczone = dolaczonePlikiKonta.current.get(id) ?? new Set<string>();
        for (const w of d.wyniki) if (w.ok) dolaczone.add(w.id); else failed++;
        dolaczonePlikiKonta.current.set(id, dolaczone);
      } catch {
        failed += doDolaczenia.length;
      }
    }
    const lacznie = files.length + (konto ? plikiKonta.length : 0);
    const wskazane = nieudane.map((n) => `„${n.nazwa}” (${n.blad})`).join("; ");
    setUploadWarning(failed > 0
      ? `Nie udało się dołączyć ${failed} z ${lacznie} plików${wskazane ? `: ${wskazane}` : ""}. `
        + `Kliknij „Zapłać” ponownie, aby zamówić analizę bez nich, albo wróć do kroku „${STEP_LABELS[1]}” i zmień pliki.`
      : null);
    return failed;
  };

  // Sprawa już istnieje (klient wrócił do pytań): zmienione dane do pisma uzupełniamy tokenem sprawy.
  const uzupelnijDanePisma = async (id: string, token: string): Promise<void> => {
    if (!danePismaPoprawne) return;
    const dane = danePismaSprawy;
    const zapis = JSON.stringify(dane);
    if (ostatnioWyslaneDanePisma.current === zapis) return;
    try {
      const res = await fetch(`${WORKER_URL}/cases/${id}/dane-pisma?token=${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ danePisma: dane }),
      });
      if (res.ok) ostatnioWyslaneDanePisma.current = zapis;
    } catch { /* dane do pisma są opcjonalne — można je uzupełnić na stronie wyniku */ }
  };

  // Kasa sprawdza token i e-mail sprawy: sprawa zapisana z innym adresem niż bieżący nie przeszłaby
  // weryfikacji, więc kreator zakłada wtedy nową (wymusNowa — po odmowie kasy dla zapisanej sprawy).
  const saveCaseToWorker = async (wymusNowa = false): Promise<{ caseId: string; accessToken: string } | null> => {
    // Zmiana opisu, kategorii albo listy plików po pierwszym zapisie nie trafiała do sprawy w Workerze,
    // a płatność uruchamiała analizę starej treści (UI02): zmieniona treść zakłada nową sprawę.
    let tresc = odciskTresci({
      categoryId: kategoria, subtypeId, answers: odpowiedziSprawy, email,
      pliki: files.map((u) => ({ name: u.file.name, size: u.file.size, lastModified: u.file.lastModified, description: u.description })),
      plikiKonta: konto ? plikiKonta : [],
      plan: cart.planId,
      dodatki: cart.addons,
    });
    let zapisanaTresc: string | null = null;
    try { zapisanaTresc = caseId ? sessionStorage.getItem(kluczTresciSprawy(caseId)) : null; } catch { /* magazyn niedostępny */ }
    if (files.length === 0 && plikiNieruszone) tresc = odciskZPlikamiSprawy(tresc, zapisanaTresc);
    const decyzja = wymusNowa || (caseId && !trescBezZmian(zapisanaTresc, tresc))
      ? "nowa"
      : decyzjaSprawy({ caseId, accessToken: caseAccessToken, email: caseEmail }, email);
    if (decyzja === "brak_tokenu") {
      setCaseId(null);
      setSaveError("Nie można wznowić poprzedniej sprawy: brakuje tokenu dostępu. Kliknij ponownie, aby zapisać ją jako nową.");
      return null;
    }
    if (decyzja === "wznow" && caseId && caseAccessToken) {
      await uzupelnijDanePisma(caseId, caseAccessToken);
      return { caseId, accessToken: caseAccessToken };
    }
    if (caseId) {
      // Pliki wysłane do poprzedniej sprawy trzeba dołączyć do nowej.
      setCaseId(null);
      wyslanePliki.current = new Set();
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`${WORKER_URL}/cases`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          category: kategoria,
          subtype: subtypeId,
          answers: odpowiedziSprawy,
          fileKeys: [],
          plan: cart.planId,
          addons: cart.addons,
          zgody: zgodyDoZapisu(consents),
          danePisma: danePismaSprawy ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({})) as { caseId?: string; accessToken?: string; error?: string; kod?: string };
      if (!res.ok) throw new Error(data.error || `Błąd serwera: ${res.status}`);
      if (!data.caseId) throw new Error(data.error || "Błąd zapisu sprawy");
      if (!data.accessToken) throw new Error("Serwer nie zwrócił tokenu sprawy. Nie można bezpiecznie kontynuować checkoutu.");
      setCaseId(data.caseId, data.accessToken, normalizujEmail(email), tresc);
      ostatnioWyslaneDanePisma.current = JSON.stringify(danePismaSprawy);
      return { caseId: data.caseId, accessToken: data.accessToken };
    } catch (err) {
      const komunikat = err instanceof Error ? err.message : "Błąd zapisu. Spróbuj ponownie.";
      trackFunnel("form_error", { krok: step, powod: "zapis_sprawy", komunikat: komunikat.slice(0, 120) });
      setSaveError(komunikat);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleCheckout = async () => {
    // Walidacja miękka: przycisk jest zawsze aktywny; brak e-maila albo zgód wymaganych prawem pokazuje komunikat
    // przy polu i przewija do niego, zamiast blokować przycisk.
    const brakZgod = missingConsents(consents);
    if (!emailValid(email) || brakZgod.length > 0) {
      setShowCheckoutErrors(true);
      trackFunnel("form_error", { krok: step, powod: !emailValid(email) ? "email" : "zgody", brakujace: brakZgod.slice(0, 8) });
      const pole = !emailValid(email)
        ? document.getElementById("pole-0")
        : document.querySelector<HTMLElement>('input[type="checkbox"][aria-required="true"]:not(:checked)');
      pole?.scrollIntoView({ behavior: "smooth", block: "center" });
      pole?.focus({ preventScroll: true });
      return;
    }
    setShowCheckoutErrors(false);
    setCheckoutLoading(true);
    setCheckoutError(null);
    let przekierowano = false;
    trackFunnel("checkout_initiated", { planId: cart.planId, totalZl: cart.totalZl, pominietePytania });
    try {
      if (cart.totalAmount <= 0) {
        setCheckoutError("Kwota do zapłaty musi być większa niż 0 zł.");
        return;
      }
      // Odmowa kasy 404 dla sprawy zapisanej wcześniej (inny e-mail, sprawa usunięta): jedna próba z nową sprawą.
      for (let proba = 0; proba < 2; proba++) {
        const sprawa = await saveCaseToWorker(proba > 0);
        if (!sprawa) return;
        const { caseId: id, accessToken } = sprawa;
        // Nieudany plik zatrzymuje tylko pierwsze kliknięcie (komunikat); kolejne zamawia bez niego — plik nie blokuje zakupu.
        if (await wyslijPliki(id, accessToken) > 0 && !uploadWarning) return;

        const res = await fetch("/api/stripe/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            category: kategoria,
            // Kwota brutto z podsumowania; kasa sprawdza ją z cennikiem netto powiększonym o VAT.
            amount: bruttoZNetto(cart.totalAmount),
            planId: cart.planId,
            addons: cart.addons,
            caseId: id,
            accessToken,
            newsletterOptIn: consents.newsletter,
          }),
        });
        const data = await res.json().catch(() => ({})) as { url?: string; error?: string };
        if (data.url) {
          zapamietajKoszyk(id, cart.planId, cart.totalZl);
          try { sessionStorage.setItem(kluczPakietuSprawy(id), cart.planId); } catch { /* bez tego postęp pokaże pełną listę kroków */ }
          trackFunnel("checkout_redirect", { planId: cart.planId, totalZl: cart.totalZl });
          // Przycisk zostaje zablokowany do końca przejścia do kasy (finally niżej go nie odblokowuje),
          // inaczej kolejne kliknięcie zakładałoby drugą sesję płatności.
          przekierowano = true;
          window.location.href = data.url;
          return;
        }
        if (res.status === 404 && proba === 0) continue;
        setCheckoutError(data.error || "Nie udało się utworzyć sesji płatności. Spróbuj ponownie.");
        return;
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Błąd połączenia. Sprawdź internet i spróbuj ponownie.");
    } finally {
      if (!przekierowano) setCheckoutLoading(false);
    }
  };

  const goTo = (target: number) => {
    setStep(target);
    trackFunnel("wizard_step_enter", { step: target, label: STEP_LABELS[target] });
    window.dispatchEvent(new CustomEvent("wizard:step-change", { detail: { step: target } }));
  };

  // „Dalej” nigdy nie jest zablokowane: bez kategorii sprawa przechodzi jako „inne”.
  const next = () => {
    if (step === 0 && !categoryId) {
      setCategoryId(kategoria);
      setSubtypeId(soleSubtype(kategoria));
      trackFunnel("category_selected", { categoryId: kategoria, domyslna: true });
    }
    if (step === 1) trackFunnel("optional_questions_done", { pominietePytania });
    if (step + 1 < TOTAL_STEPS) goTo(step + 1);
  };

  const skipToPayment = () => {
    trackFunnel("optional_questions_skipped", { pominietePytania });
    goTo(TOTAL_STEPS - 1);
  };

  const back = () => {
    if (step > 0) {
      const prev = step - 1;
      setStep(prev);
      trackFunnel("wizard_step_back", { from: step, to: prev });
      window.dispatchEvent(new CustomEvent("wizard:step-change", { detail: { step: prev } }));
    }
  };

  const isPaymentStep = step === TOTAL_STEPS - 1;
  const etykietaKategorii = categories.find((c) => c.id === kategoria)?.label;

  // Nawigacja, `main`, treść strony i stopka są w `Kreator` poza granicą Suspense: tu tylko interaktywny kreator.
  return (
        <div className="mx-auto max-w-[var(--container-narrow)] px-4 sm:px-6">
          {konto ? (
            <>
              <h1 className="text-3xl md:text-4xl font-bold font-display mb-4">Uruchom analizę</h1>
              <PanelNawigacja aktywna="zlecenie" />
            </>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] mb-6"
            >
              <ArrowLeft size={14} /> Strona główna
            </Link>
          )}

          <div ref={poczatekFormularza} className="scroll-mt-24">
            <WizardProgress currentStep={step} totalSteps={TOTAL_STEPS} labels={STEP_LABELS} />
          </div>
          {/* Czytnik ekranu inaczej nie dowie sie o zmianie kroku - wskaznik jest wylacznie wizualny. */}
          <p className="sr-only" role="status" aria-live="polite">
            Krok {step + 1} z {TOTAL_STEPS}: {STEP_LABELS[step]}
          </p>

          <div data-czat-omija className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-4 sm:p-6 md:p-8">

            {/* ─── KROK 0: SPRAWA — wybór kategorii (dotknięcie przechodzi dalej) ──── */}
            {step === 0 && (
              <div className="space-y-4">
                <StepCategory
                  selected={categoryId}
                  onSelect={(id) => {
                    // Ponowne dotknięcie wybranej kategorii (np. przypadkowe na telefonie) nie kasuje odpowiedzi.
                    if (id !== categoryId) {
                      setCategoryId(id);
                      // Kategoria z jednym podtypem pomija jego wybór
                      setSubtypeId(soleSubtype(id));
                      setAnswers({});
                      trackFunnel("category_selected", { categoryId: id });
                    }
                    goTo(1);
                  }}
                />
                <p className="text-xs text-[var(--color-text-muted)]">
                  Nie wiesz, którą wybrać? Kliknij „Dalej” — przyjmiemy „Inne” i przeanalizujemy sprawę na podstawie
                  Twojego opisu i dokumentów.
                </p>
              </div>
            )}

            {/* ─── KROK 1: DODATKOWE INFORMACJE (zalecane) — do pominięcia jednym przyciskiem ─ */}
            {step === 1 && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                  <p className="text-sm">
                    <span className="text-[var(--color-text-muted)]">Sprawa: </span>
                    <span className="font-medium">{etykietaKategorii}</span>{" "}
                    <button type="button" onClick={() => goTo(0)} className="underline text-[var(--color-text-link)] text-xs">zmień</button>
                  </p>
                  <button
                    type="button"
                    onClick={skipToPayment}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-brand-primary)] hover:underline"
                  >
                    Pomiń i przejdź do płatności <ArrowRight size={14} />
                  </button>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] -mt-4">
                  Wszystko na tym ekranie jest zalecane, nie obowiązkowe: każda odpowiedź, opis i dokument pomagają
                  w analizie, ale zamówisz ją także bez nich.
                </p>
                {uwagaKoszyka && (
                  <p role="status" className="text-sm text-[var(--color-warning)]">{uwagaKoszyka}</p>
                )}

                {categoryId && (subtypes[categoryId]?.length || 0) > 1 && (
                  <StepSubtype
                    categoryId={categoryId}
                    selected={subtypeId}
                    onSelect={(id) => {
                      setSubtypeId(id);
                      trackFunnel("subtype_selected", { categoryId, subtypeId: id });
                    }}
                  />
                )}

                <div className="pt-2 border-t border-[var(--color-border-subtle)]">
                  <StepQuestions
                    questions={currentQuestions}
                    answers={answers}
                    onAnswer={(id, val) => setAnswers(prev => ({ ...prev, [id]: val }))}
                  />
                </div>

                <StepUpload files={files} onFilesChange={(lista) => { setPlikiNieruszone(false); setFiles(lista); }} plikowZKonta={konto ? plikiKonta.length : 0} />
                {plikiZSprawy && files.length === 0 && (
                  <p role="status" className="text-sm text-[var(--color-text-secondary)]">
                    Dokumenty dodane wcześniej ({plikiZapisanejSprawy}) są już dołączone do zgłoszenia. Nie musisz ich dodawać ponownie.
                  </p>
                )}
                {konto && (
                  <WyborPlikowKonta
                    pliki={konto.pliki}
                    wybrane={plikiKonta}
                    onZmiana={(wybrane) => { setPlikiNieruszone(false); setPlikiKonta(wybrane); }}
                  />
                )}

                <details
                  className="pt-2 border-t border-[var(--color-border-subtle)]"
                  open={danePismaOtwarte}
                  onToggle={(e) => setDanePismaOtwarte(e.currentTarget.open)}
                >
                  <summary className="cursor-pointer list-none">
                    <h2 className="text-xl md:text-2xl font-bold mb-1 font-display">
                      Dane do pisma <span className="text-sm font-normal text-[var(--color-text-muted)]">(opcjonalnie)</span>
                    </h2>
                    <p className="text-sm text-[var(--color-text-secondary)]">
                      Podaj dane stron, a komparycja pisma będzie wypełniona, zamiast nawiasów do uzupełnienia. Rozwiń, aby wpisać.
                    </p>
                  </summary>
                  <div className="mt-5">
                    <DanePisma
                      idPrefiks="kreator-dane-pisma"
                      wartosci={danePisma}
                      bledy={bledyDanychPisma}
                      onZmiana={(pole: PoleDanychPisma, wartosc: string) => setDanePisma((prev) => ({ ...prev, [pole]: wartosc }))}
                    />
                    {!danePismaPoprawne && (
                      <p role="status" className="text-xs text-[var(--color-text-secondary)] mt-3">
                        Pola zaznaczone na czerwono nie zablokują zamówienia: bez poprawki pominiemy dane do pisma,
                        a uzupełnisz je na stronie wyniku.
                      </p>
                    )}
                  </div>
                </details>

                <div className="pt-2 border-t border-[var(--color-border-subtle)]">
                  <StepSummary subtypeId={subtypeId} answers={odpowiedziSprawy} fileCount={files.length + plikiKonta.length} />
                </div>

                <div className="pt-2 border-t border-[var(--color-border-subtle)]">
                  <FreePreview
                    categoryId={kategoria}
                    subtypeId={subtypeId ?? ""}
                    answers={odpowiedziSprawy}
                    planId={cart.planId}
                  />
                </div>
              </div>
            )}

            {/* ─── KROK 2: PŁATNOŚĆ — pakiet (domyślnie zaznaczony), e-mail, zgody ─── */}
            {step === 2 && (
              <div className="space-y-8">
                <StepCart key={wersjaKoszyka} fileCount={files.length + plikiKonta.length} initialPlanId={cart.planId} initialAddons={cart.addons} onChange={setCart} />

                {(platnoscPrzerwana || (plikiZSprawy && files.length === 0)) && (
                  <p role="status" className="text-sm text-[var(--color-text-secondary)]">
                    {platnoscPrzerwana && "Płatność nie została dokończona i nic nie pobraliśmy. Możesz zapłacić ponownie. "}
                    {plikiZSprawy && files.length === 0 && `Dokumenty dodane wcześniej (${plikiZapisanejSprawy}) są już dołączone do zgłoszenia.`}
                  </p>
                )}

                <div className="pt-6 border-t border-[var(--color-border-subtle)]">
                  <CheckoutDetails
                    email={email}
                    onEmailChange={konto ? () => undefined : setEmail}
                    emailLocked={!!konto}
                    consents={consents}
                    onConsentChange={(key, val) => setConsents(prev => ({ ...prev, [key]: val }))}
                    showErrors={showCheckoutErrors}
                  />
                </div>

                {/* Trust signals + przycisk płatności */}
                <div className="pt-6 border-t border-[var(--color-border-subtle)]">
                  <div className="mb-6 p-4 rounded-xl bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
                    <p className="text-xs text-[var(--color-text-muted)] mb-2 font-semibold uppercase tracking-wide">Twoje zamówienie</p>
                    <p className="text-sm font-medium">{nazwaZamowienia(cart.planId, cart.addons)}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      {etykietaKategorii} · dokumenty: {files.length + plikiKonta.length}
                      {pominietePytania > 0 && ` · pytania bez odpowiedzi: ${pominietePytania} (możesz je uzupełnić)`}
                    </p>
                    <RozbicieVat nettoGr={cart.totalAmount} className="mt-2" />
                  </div>

                  {/* Trust badges nad CTA */}
                  <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5 text-xs text-[var(--color-text-secondary)]">
                    <li className="flex items-start gap-2">
                      <Shield size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
                      <span>Płatność SSL · Stripe Level 1 PCI DSS</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <RotateCcw size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
                      <span>100% zwrot przy błędzie merytorycznym</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ClockIcon size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
                      {cart.planId === PREMIUM_PLAN.id
                        ? <span>Odpowiedź eksperta {CZAS_KONSULTACJI.odpowiedz}</span>
                        : <span>Wynik {KROTKO_CZAS_ANALIZY} {POCZATEK_LICZENIA}</span>}
                    </li>
                  </ul>

                  <p className="text-xs text-[var(--color-text-muted)] mb-4 text-center">
                    {METODY_PLATNOSCI_PASEK}
                  </p>
                  {uploadWarning && (
                    <div role="alert" className="mb-4">
                      <p className="text-sm text-[var(--color-warning)] mb-2">{uploadWarning}</p>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-sm font-medium underline text-[var(--color-text-link)]"
                      >
                        Wróć do plików
                      </button>
                    </div>
                  )}
                  {saveError && (
                    <p role="alert" className="text-sm text-[var(--color-error)] mb-4">{saveError}</p>
                  )}
                  {checkoutError && (
                    <p role="alert" className="text-sm text-[var(--color-error)] mb-4">{checkoutError}</p>
                  )}
                  {showCheckoutErrors && (!emailValid(email) || missingConsents(consents).length > 0) && (
                    <p role="alert" className="text-sm text-[var(--color-error)] mb-4">
                      {!emailValid(email)
                        ? "Podaj poprawny adres e-mail — wyślemy na niego wynik i potwierdzenie zakupu."
                        : "Zaznacz akceptację Regulaminu i OWU oraz oba oświadczenia o rozpoczęciu analizy."}
                    </p>
                  )}
                  <button
                    onClick={() => void handleCheckout()}
                    disabled={checkoutLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-50"
                  >
                    {checkoutLoading
                      ? <><Loader2 size={18} className="animate-spin" /> Przekierowuję...</>
                      : cart.planId === PREMIUM_PLAN.id
                        ? `Zapłać ${kwotaZGroszami(bruttoZNetto(cart.totalAmount))} i zamów konsultację`
                        : `Zapłać ${kwotaZGroszami(bruttoZNetto(cart.totalAmount))} i otrzymaj analizę`}
                  </button>
                  <p className="text-[11px] text-[var(--color-text-muted)] mt-3 text-center">
                    Masz pytanie? Napisz na{" "}
                    <a href="mailto:support@e-kancelaria.app" className="underline">support@e-kancelaria.app</a>
                  </p>
                </div>
              </div>
            )}

            {/* ─── Nawigacja: przycisk główny zawsze aktywny (poza zapisem) ───────── */}
            {!isPaymentStep && (
              <div className="flex flex-col gap-3 mt-8 pt-6 border-t border-[var(--color-border-subtle)]">
                {saveError && (
                  <p role="alert" className="text-sm text-[var(--color-error)] text-center">{saveError}</p>
                )}
                <div className="flex justify-between gap-3">
                  <button
                    onClick={back}
                    disabled={step === 0 || saving}
                    className="inline-flex items-center gap-1 px-5 py-2.5 rounded-[var(--radius-button)] text-sm font-medium border border-[var(--color-border-default)] hover:bg-[var(--color-bg-surface-2)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft size={16} /> Wstecz
                  </button>
                  <button
                    onClick={next}
                    disabled={saving}
                    className="inline-flex items-center gap-1 px-5 py-2.5 rounded-[var(--radius-button)] text-sm font-semibold bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    {saving
                      ? <><Loader2 size={16} className="animate-spin" /> Zapisuję...</>
                      : <>{step === 1 ? "Przejdź do płatności" : "Dalej"} <ArrowRight size={16} /></>}
                  </button>
                </div>
              </div>
            )}

            {/* Nawigacja na kroku płatności — tylko Wstecz */}
            {isPaymentStep && (
              <div className="mt-4 text-center">
                <button
                  onClick={back}
                  disabled={checkoutLoading}
                  className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ArrowLeft size={14} /> Wróć do informacji o sprawie
                </button>
              </div>
            )}
          </div>
        </div>
  );
}
