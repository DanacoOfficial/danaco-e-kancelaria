// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Mail, Clock, FileText, User as UserIcon, ShieldCheck as ShieldIcon } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import LogoutButton from "./LogoutButton";
import { adresAdministratora } from "@/lib/admin";
import UnsubscribeButton from "./UnsubscribeButton";
import FormularzProfilu, { type DaneProfilu } from "./FormularzProfilu";
import DaneKonta from "./DaneKonta";
import AbonamentPanel, { type StanAbonamentu } from "./AbonamentPanel";
import KontoB2BPanel, { type StanKontaB2B } from "./KontoB2BPanel";
import { BASE_PLANS, PREMIUM_PLAN } from "@/data/plans";
import { odczytKonta, odczytListy } from "./odczyt";
import PanelNawigacja from "@/components/konto/PanelNawigacja";
import PlanKontaKarta from "@/components/konto/PlanKontaKarta";
import SprawaWPrzestrzeni from "@/components/konto/SprawaWPrzestrzeni";
import type { StanKonta } from "@/lib/konto";
import { naglowkiWorkera, zWorkera } from "@/lib/sesja";
import { formatKwoty } from "@/lib/produkty";

export const dynamic = "force-dynamic";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

interface MeResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  newsletter: { subscribed: boolean; subscribedAt: number | null; unsubscribedAt: number | null };
  paidCasesCount: number;
  lastActiveAt: number | null;
  createdAt: number;
  profil?: DaneProfilu;
}

interface CasesResponse {
  cases: Array<{
    id: string;
    category: string;
    subtype: string | null;
    plan: string;
    status: string;
    created_at: number;
    updated_at: number;
    oplacona?: boolean;
    ma_pismo?: boolean;
    tresc?: boolean;
    w_przestrzeni?: boolean;
    tresc_usuwana_po?: number | null;
  }>;
}

interface ZamowienieKonta {
  id: string;
  produkt: string;
  produktId: string;
  kwotaGr: number;
  waluta: "pln" | "eur";
  status: string;
  token: string;
  createdAt: number;
}

const STATUSY_ZAMOWIEN: Record<string, string> = {
  oplacone: "opłacone", nieudane: "płatność nieudana", zwrocone: "zwrócone",
};

// Filtr listy spraw z adresu (?sprawy=), bo panel jest komponentem serwerowym.
const FILTRY: Array<{ klucz: string; etykieta: string; pasuje: (c: { status: string; oplacona?: boolean }) => boolean }> = [
  { klucz: "wszystkie", etykieta: "Wszystkie", pasuje: () => true },
  { klucz: "w-toku", etykieta: "W toku", pasuje: (c) => c.status === "paid" || c.status === "analyzing" },
  { klucz: "gotowe", etykieta: "Gotowe", pasuje: (c) => c.status === "completed" },
  { klucz: "nieoplacone", etykieta: "Nieopłacone", pasuje: (c) => !c.oplacona && c.status !== "completed" },
];

const CATEGORY_LABELS: Record<string, string> = {
  "pismo-sad": "Pismo z sądu",
  "umowa-podpis": "Analiza umowy",
  "sprawa-umowa": "Spór z umowy",
  "rozwod": "Rozwód / alimenty",
  "windykacja": "Windykacja",
  "wyrok-odwolanie": "Odwołanie od wyroku",
  "podejrzany": "Sprawa karna",
  "praca": "Prawo pracy",
  "firma": "Firma",
  "spadek": "Sprawa spadkowa",
  "konsument": "Sprawa konsumencka",
  "inne": "Inne",
};

// Nazwy pakietow z jednego zrodla (data/plans.ts), jak w kreatorze i na kasie.
const PLAN_LABELS: Record<string, string> = {
  demo: "Demo",
  ...Object.fromEntries([...BASE_PLANS, PREMIUM_PLAN].map((p) => [p.id, p.name])),
};

// Stany sprawy w Workerze: pending, paid, analyzing, completed, error. Klucze „created” i „failed”
// nie występowały, więc oczekująca i błędna sprawa wyświetlały się surowo jako „pending” i „error”.
const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "Czeka na płatność", color: "text-[var(--color-text-muted)]" },
  paid: { label: "Opłacona", color: "text-[var(--color-brand-primary)]" },
  analyzing: { label: "W analizie", color: "text-[var(--color-brand-primary)]" },
  completed: { label: "Gotowa", color: "text-[var(--color-success)]" },
  error: { label: "Błąd analizy", color: "text-[var(--color-error)]" },
  refunded: { label: "Płatność zwrócona", color: "text-[var(--color-text-muted)]" },
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
}

const pobierz = async (sciezka: string, cookieHeader: string) =>
  fetch(`${WORKER_URL}${sciezka}`, { headers: await naglowkiWorkera(cookieHeader), cache: "no-store", signal: AbortSignal.timeout(8000) });

export default async function PanelPage({ searchParams }: { searchParams?: Promise<{ sprawy?: string }> }) {
  const parametry = (await searchParams) ?? {};
  const filtr = FILTRY.find((f) => f.klucz === parametry.sprawy) ?? FILTRY[0];
  const cookieStore = await cookies();
  const session = cookieStore.get("ek_session");
  if (!session) redirect("/zaloguj?powrot=%2Fpanel");

  const cookieHeader = `ek_session=${session.value}`;

  // Awaria odczytu to inny stan niż pusta lista (UI06): klient z historią zakupów nie może zobaczyć
  // „Nie masz jeszcze zleceń” tylko dlatego, że Worker chwilowo nie odpowiedział.
  const [konto, sprawy, admin, odczytAbonamentu, stanKonta, zamowienia] = await Promise.all([
    odczytKonta<MeResponse>(() => pobierz("/users/me", cookieHeader)),
    odczytListy<CasesResponse["cases"][number]>(() => pobierz("/users/me/cases", cookieHeader), "cases"),
    adresAdministratora(),
    odczytKonta<{ abonament: StanAbonamentu | null; b2b?: StanKontaB2B | null }>(() => pobierz("/abonament", cookieHeader)),
    zWorkera<StanKonta>("/konto/stan", cookieHeader),
    zWorkera<{ zamowienia: ZamowienieKonta[] }>("/konto/zamowienia", cookieHeader),
  ]);

  if (konto.stan === "brak_dostepu") redirect("/zaloguj?powrot=%2Fpanel");
  if (konto.stan !== "ok") return <PanelNiedostepny />;
  const user = konto.dane;
  const cases = sprawy.stan === "ok" ? sprawy.dane : [];
  const abonament = odczytAbonamentu.stan === "ok" ? odczytAbonamentu.dane.abonament : null;
  const kontoB2B = odczytAbonamentu.stan === "ok" ? odczytAbonamentu.dane.b2b ?? null : null;

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-5xl px-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display mb-1">Twoje konto</h1>
              <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-2">
                <Mail size={14} className="text-[var(--color-text-muted)]" />
                {user.email}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/panel/zlecenie"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Uruchom analizę <ArrowRight size={14} />
              </Link>
              {admin && (
                <Link
                  href="/administracja"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-brand-gold)]/40 text-sm font-semibold text-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold)]/10 transition-colors"
                >
                  Zaplecze
                </Link>
              )}
              <LogoutButton />
            </div>
          </div>

          <PanelNawigacja aktywna="przeglad" />

          {stanKonta && <PlanKontaKarta stan={stanKonta} />}

          {kontoB2B && <KontoB2BPanel poczatkowy={kontoB2B} />}
          {abonament && <AbonamentPanel poczatkowy={abonament} />}
          {odczytAbonamentu.stan === "niedostepny" && (
            <Uwaga tresc="Nie udało się teraz odczytać stanu abonamentu. Odśwież stronę za chwilę — jeśli masz abonament, nic się z nim nie stało." />
          )}

          {/* Grid */}
          <div className="grid lg:grid-cols-2 gap-4 mb-8">

            {/* Quick stats */}
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-4">
                Konto
              </h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--color-text-muted)]">Spraw razem</dt>
                  <dd className="font-semibold">{sprawy.stan === "ok" ? cases.length : "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-text-muted)]">Opłaconych</dt>
                  <dd className="font-semibold">{user.paidCasesCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--color-text-muted)]">Konto od</dt>
                  <dd className="font-semibold">{formatDate(user.createdAt)}</dd>
                </div>
                <div className="flex justify-between pt-2 border-t border-[var(--color-border-subtle)]">
                  <dt className="text-[var(--color-text-muted)]">Newsletter</dt>
                  <dd>
                    {user.newsletter.subscribed ? (
                      <UnsubscribeButton />
                    ) : (
                      <span className="text-[var(--color-text-muted)] text-xs">wypisany</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Historia spraw */}
          <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
            <h2 className="text-lg font-bold font-display mb-4 flex items-center gap-2">
              <FileText size={18} className="text-[var(--color-text-muted)]" />
              Analizy i pisma
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Zakończona analiza zostaje na koncie w przestrzeni konta (liczy się do limitu planu) — po 30 dniach trafia
              tam automatycznie. Treść analizy zwolnionej z przestrzeni usuwamy po 30 dniach. Gdy plan konta przestanie
              być opłacany, treści zapisane do końca opłaconego okresu usuwamy 30 dni po jego upływie.
            </p>

            {sprawy.stan !== "ok" ? (
              <Uwaga tresc="Nie udało się teraz wczytać historii spraw. Twoje sprawy i wyniki są bezpieczne — odśwież stronę za chwilę albo napisz na support@e-kancelaria.app." />
            ) : cases.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                  Nie masz jeszcze zleceń. Zacznij od zgłoszenia sprawy albo zobacz przykład analizy.
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <Link
                    href="/przyklad-analizy"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm hover:bg-[var(--color-bg-surface-2)] transition-colors"
                  >
                    Zobacz przykład analizy
                  </Link>
                  <Link
                    href="/panel/zlecenie"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                  >
                    Uruchom analizę
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border-subtle)] -mx-6">
                <nav aria-label="Filtr spraw" className="flex flex-wrap gap-2 px-6 pb-3">
                  {FILTRY.map((f) => (
                    <Link
                      key={f.klucz}
                      href={f.klucz === "wszystkie" ? "/panel" : `/panel?sprawy=${f.klucz}`}
                      aria-current={f.klucz === filtr.klucz ? "page" : undefined}
                      className={`text-xs font-semibold px-3 py-1 rounded-full border ${f.klucz === filtr.klucz ? "bg-[var(--color-brand-primary)] text-white border-[var(--color-brand-primary)]" : "border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-2)]"}`}
                    >
                      {f.etykieta} ({cases.filter(f.pasuje).length})
                    </Link>
                  ))}
                </nav>
                {cases.filter(filtr.pasuje).length === 0 && (
                  <p className="px-6 py-4 text-sm text-[var(--color-text-muted)]">Brak spraw w tym widoku.</p>
                )}
                {cases.filter(filtr.pasuje).map((c) => {
                  const statusMeta = STATUS_LABELS[c.status] || { label: c.status, color: "text-[var(--color-text-muted)]" };
                  return (
                    <div key={c.id} className="flex flex-col sm:flex-row sm:items-center gap-2 hover:bg-[var(--color-bg-surface-2)] transition-colors">
                    <Link
                      href={`/wynik/${c.id}`}
                      className="flex flex-1 min-w-0 items-center justify-between gap-4 px-6 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">
                          {CATEGORY_LABELS[c.category] || c.category}
                          {c.subtype && (
                            <span className="text-[var(--color-text-muted)] font-normal">
                              {" · "}
                              {c.subtype.replace(/-/g, " ")}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)] flex items-center gap-2 mt-0.5">
                          <Clock size={11} /> {formatDate(c.created_at)}
                          <span>·</span>
                          <span>{PLAN_LABELS[c.plan] || c.plan}</span>
                          <span>·</span>
                          <span>{c.oplacona ? "opłacona" : c.plan === "demo" ? "bezpłatna" : "nieopłacona"}</span>
                          {c.ma_pismo && <><span>·</span><span>z pismem</span></>}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`text-xs font-semibold ${statusMeta.color}`}>
                          {statusMeta.label}
                        </span>
                        <ArrowRight size={14} className="text-[var(--color-text-muted)]" />
                      </div>
                    </Link>
                    {c.status === "completed" && (
                      <div className="px-6 pb-3 sm:pb-0 sm:pr-6 sm:pl-0 shrink-0">
                        <SprawaWPrzestrzeni
                          caseId={c.id}
                          wPrzestrzeni={!!c.w_przestrzeni}
                          tresc={c.tresc !== false}
                          usuwanaPo={c.tresc_usuwana_po ?? null}
                        />
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Zamówienia konta: plany, kredyty i pozostałe produkty */}
          {(zamowienia?.zamowienia.length ?? 0) > 0 && (
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 mt-4">
              <h2 className="text-lg font-bold font-display mb-4">Zamówienia</h2>
              <ul className="divide-y divide-[var(--color-border-subtle)] -mx-6">
                {zamowienia!.zamowienia.map((z) => (
                  <li key={z.id}>
                    <Link
                      href={`/zamowienie/${z.id}?token=${encodeURIComponent(z.token)}`}
                      className="flex items-center justify-between gap-4 px-6 py-3 hover:bg-[var(--color-bg-surface-2)] transition-colors text-sm"
                    >
                      <span className="min-w-0">
                        <span className="font-medium">{z.produkt}</span>
                        <span className="block text-xs text-[var(--color-text-muted)]">{formatDate(z.createdAt)} · {formatKwoty(z.kwotaGr, z.waluta)} brutto</span>
                      </span>
                      <span className="text-xs font-semibold text-[var(--color-text-secondary)]">{STATUSY_ZAMOWIEN[z.status] ?? z.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Dane do zgłoszeń i faktury */}
          <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 mt-4">
            <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
              <UserIcon size={18} className="text-[var(--color-brand-primary)]" />
              Twoje dane
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-5">
              Uzupełnij raz — przy kolejnym zgłoszeniu nie będziesz ich wpisywać ponownie.
            </p>
            <FormularzProfilu email={user.email}
              dane={
                user.profil ?? {
                  imie_nazwisko: null, telefon: null, firma: null, nip: null,
                  adres: null, kod_pocztowy: null, miejscowosc: null,
                }
              }
            />
          </div>

          {/* Zarządzanie kontem */}
          <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 mt-4">
            <h2 className="text-lg font-bold font-display mb-5 flex items-center gap-2">
              <ShieldIcon size={18} className="text-[var(--color-brand-primary)]" />
              Konto i prywatność
            </h2>
            <DaneKonta newsletterWlaczony={user.newsletter.subscribed} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Uwaga({ tresc }: { tresc: string }) {
  return (
    <p role="status" className="mb-6 rounded-[var(--radius-card)] border border-[var(--color-warning)]/40 bg-[var(--color-bg-surface)] px-4 py-3 text-sm text-[var(--color-text-secondary)]">
      {tresc}
    </p>
  );
}

function PanelNiedostepny() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-xl px-6 text-center">
          <h1 className="text-2xl font-bold font-display mb-3">Panel chwilowo niedostępny</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6">
            Nie udało się połączyć z serwerem kont. Twoje konto i sprawy są bezpieczne — odśwież stronę za chwilę.
          </p>
          <Link href="/panel" className="inline-flex px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold">
            Spróbuj ponownie
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

