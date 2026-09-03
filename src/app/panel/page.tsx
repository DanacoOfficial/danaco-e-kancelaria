import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Mail, Sparkles, Trophy, Clock, FileText, User as UserIcon, ShieldCheck as ShieldIcon } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import LogoutButton from "./LogoutButton";
import { adresAdministratora } from "@/lib/admin";
import UnsubscribeButton from "./UnsubscribeButton";
import FormularzProfilu, { type DaneProfilu } from "./FormularzProfilu";
import DaneKonta from "./DaneKonta";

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

interface LoyaltyResponse {
  paidCasesCount: number;
  cyclePosition: number;
  nextReward: "50%" | "1zl" | null;
  nextAtCaseNumber: number | null;
  progressToNextPercent: number;
  isActive: boolean;
  activeUntil: number | null;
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
  }>;
}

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
  "inne": "Inne",
};

const PLAN_LABELS: Record<string, string> = {
  demo: "Demo",
  basic: "Analiza",
  standard: "Analiza + Strategia",
  pro: "Analiza + Pismo",
  enterprise: "Pismo + Strategia",
  "pakiet-sprawy": "Pakiet Sprawy",
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  created: { label: "Utworzona", color: "text-[var(--color-text-muted)]" },
  paid: { label: "Opłacona", color: "text-[var(--color-brand-primary)]" },
  analyzing: { label: "W analizie", color: "text-[var(--color-brand-primary)]" },
  completed: { label: "Gotowa", color: "text-[var(--color-success)]" },
  failed: { label: "Błąd", color: "text-[var(--color-error)]" },
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
}

async function fetchUser(cookieHeader: string): Promise<MeResponse | null> {
  const res = await fetch(`${WORKER_URL}/users/me`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as MeResponse;
}

async function fetchLoyalty(cookieHeader: string): Promise<LoyaltyResponse | null> {
  const res = await fetch(`${WORKER_URL}/users/me/loyalty`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as LoyaltyResponse;
}

async function fetchCases(cookieHeader: string): Promise<CasesResponse["cases"]> {
  const res = await fetch(`${WORKER_URL}/users/me/cases`, {
    headers: { Cookie: cookieHeader },
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = (await res.json()) as CasesResponse;
  return data.cases || [];
}

export default async function PanelPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get("ek_session");
  if (!session) redirect("/zaloguj");

  const cookieHeader = `ek_session=${session.value}`;

  const [user, loyalty, cases, admin] = await Promise.all([
    fetchUser(cookieHeader),
    fetchLoyalty(cookieHeader),
    fetchCases(cookieHeader),
    adresAdministratora(),
  ]);

  if (!user) redirect("/zaloguj");

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-default)] px-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display mb-1">Twoje konto</h1>
              <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-2">
                <Mail size={14} className="text-[var(--color-text-muted)]" />
                {user.email}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
              >
                Nowa sprawa <ArrowRight size={14} />
              </Link>
              {admin && (
                <Link
                  href="/panel/statystyki"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-brand-gold)]/40 text-sm font-semibold text-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold)]/10 transition-colors"
                >
                  Zaplecze
                </Link>
              )}
              <LogoutButton />
            </div>
          </div>

          {/* Grid */}
          <div className="grid lg:grid-cols-3 gap-4 mb-8">
            {/* Loyalty card */}
            {loyalty && (
              <div className="lg:col-span-2 bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="inline-flex w-10 h-10 rounded-full bg-[var(--color-brand-50)] items-center justify-center">
                    {loyalty.nextReward === "1zl" ? (
                      <Trophy className="text-[var(--color-brand-primary)]" size={18} />
                    ) : (
                      <Sparkles className="text-[var(--color-brand-primary)]" size={18} />
                    )}
                  </div>
                  <h2 className="text-lg font-bold font-display">Program lojalnościowy</h2>
                </div>

                {loyalty.isActive ? (
                  <>
                    <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                      Opłaconych spraw: <span className="font-semibold text-[var(--color-text-primary)]">{loyalty.paidCasesCount}</span>
                      {loyalty.nextReward && (
                        <>
                          {" "}
                          · Następna nagroda:{" "}
                          <span className="font-semibold text-[var(--color-brand-primary)]">
                            {loyalty.nextReward === "50%" ? "−50%" : "tylko 1 zł"}
                          </span>
                          {loyalty.nextAtCaseNumber && (
                            <> przy {loyalty.nextAtCaseNumber}. sprawie</>
                          )}
                        </>
                      )}
                    </p>

                    {/* Progress bar — 10 kropek */}
                    <div className="flex gap-1 mb-3">
                      {Array.from({ length: 10 }, (_, i) => {
                        const pos = i + 1;
                        const isFilled = pos <= loyalty.cyclePosition;
                        const isReward = pos === 5 || pos === 10;
                        return (
                          <div
                            key={i}
                            className={`flex-1 h-2 rounded-full transition-colors ${
                              isFilled
                                ? isReward
                                  ? "bg-[var(--color-brand-primary)]"
                                  : "bg-[var(--color-brand-primary)]/60"
                                : isReward
                                ? "bg-[var(--color-brand-50)] border border-[var(--color-brand-primary)]/30"
                                : "bg-[var(--color-bg-surface-2)]"
                            }`}
                            title={
                              pos === 5
                                ? "5. sprawa — −50%"
                                : pos === 10
                                ? "10. sprawa za 1 zł"
                                : `${pos}. sprawa`
                            }
                          />
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] text-[var(--color-text-muted)] uppercase tracking-wide">
                      <span>Start</span>
                      <span>5. sprawa −50%</span>
                      <span>10. sprawa za 1 zł</span>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-[var(--color-text-secondary)] py-3">
                    <p className="mb-2">
                      Program jest aktywny, jeśli logowałeś się w ostatnich 12 miesiącach.
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Twoje konto pozostaje — zamów kolejną sprawę, żeby wznowić licznik.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Quick stats */}
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-4">
                Konto
              </h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--color-text-muted)]">Spraw razem</dt>
                  <dd className="font-semibold">{cases.length}</dd>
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
              Historia spraw
            </h2>

            {cases.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                  Nie masz jeszcze zleceń. Zacznij od darmowego demo albo pełnej analizy.
                </p>
                <div className="flex gap-2 justify-center">
                  <Link
                    href="/zgloszenie?pakiet=demo"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm hover:bg-[var(--color-bg-surface-2)] transition-colors"
                  >
                    Demo za 0 zł
                  </Link>
                  <Link
                    href="/cennik"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors"
                  >
                    Zobacz cennik
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[var(--color-border-subtle)] -mx-6">
                {cases.map((c) => {
                  const statusMeta = STATUS_LABELS[c.status] || { label: c.status, color: "text-[var(--color-text-muted)]" };
                  return (
                    <Link
                      key={c.id}
                      href={`/wynik/${c.id}`}
                      className="flex items-center justify-between gap-4 px-6 py-3 hover:bg-[var(--color-bg-surface-2)] transition-colors"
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
                        </p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`text-xs font-semibold ${statusMeta.color}`}>
                          {statusMeta.label}
                        </span>
                        <ArrowRight size={14} className="text-[var(--color-text-muted)]" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dane do zgłoszeń i faktury */}
          <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 mt-4">
            <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
              <UserIcon size={18} className="text-[var(--color-brand-primary)]" />
              Twoje dane
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-5">
              Uzupełnij raz — przy kolejnym zgłoszeniu nie będziesz ich wpisywać ponownie.
            </p>
            <FormularzProfilu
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
