import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3, Users, AlertTriangle, CreditCard, FileText,
  ArrowLeft, RefreshCw, ServerCrash,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { adresAdministratora } from "@/lib/admin";
import { wczytajRuch, pobierzSprzedaz, pobierzPlatnosci } from "@/lib/statystyki";
import { Slupki, Lejek, Kafelek } from "./Wykresy";

export const metadata: Metadata = {
  title: "Zaplecze — statystyki",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function data(ms: number): string {
  return new Date(ms).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Kroki kreatora zgłoszenia — numeracja z formularza.
const KROKI: Record<number, string> = {
  0: "Krok 1 — rodzaj sprawy",
  1: "Krok 2 — szczegóły i dokumenty",
  2: "Krok 3 — wybór pakietu i płatność",
};

const ETYKIETY_STATUSU: Record<string, string> = {
  completed: "zakończone",
  analyzing: "w analizie",
  pending: "oczekujące",
  error: "błąd",
  failed: "nieudane",
};

export default async function StronaStatystyk() {
  const admin = await adresAdministratora();
  if (!admin) redirect("/panel");

  const [ruch, sprzedaz, platnosci] = await Promise.all([
    wczytajRuch(),
    pobierzSprzedaz(),
    pobierzPlatnosci(30),
  ]);

  const dni = ruch?.dni ?? [];
  const ostatnie7 = dni.slice(-7);
  const sumaOdslon = ostatnie7.reduce((s, d) => s + d.odslony, 0);
  const sumaGosci = ostatnie7.reduce((s, d) => s + d.goscie, 0);
  const suma5xx = dni.reduce((s, d) => s + d.bledy_5xx, 0);
  const suma4xx = dni.reduce((s, d) => s + d.bledy_4xx, 0);
  const sumaFormularz = dni.reduce((s, d) => s + (d.lejek?.formularz ?? 0), 0);
  const sumaKasa = dni.reduce((s, d) => s + (d.lejek?.kasa ?? 0), 0);
  const sumaKasaBlad = dni.reduce((s, d) => s + (d.lejek?.kasa_blad ?? 0), 0);
  const bledneAnalizy = (sprzedaz?.wgStatusu?.error ?? 0) + (sprzedaz?.wgStatusu?.failed ?? 0);

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-default)] px-6">
          <Link
            href="/panel"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-brand-primary)] transition-colors mb-6"
          >
            <ArrowLeft size={14} aria-hidden="true" /> Twoje konto
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold font-display mb-1 flex items-center gap-2.5">
                <BarChart3 size={28} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
                Zaplecze
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)]">
                Zalogowany jako {admin}
                {ruch && (
                  <>
                    {" · "}dane ruchu z {new Date(ruch.wygenerowano).toLocaleString("pl-PL")}
                  </>
                )}
              </p>
            </div>
            <a
              href="/panel/statystyki"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] text-sm font-medium hover:border-[var(--color-brand-primary)] transition-colors"
            >
              <RefreshCw size={14} aria-hidden="true" /> Odśwież
            </a>
          </div>

          {/* Kafelki */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
            <Kafelek
              etykieta="Odsłony (7 dni)"
              wartosc={sumaOdslon}
              opis={`${sumaGosci} unikalnych odwiedzających`}
            />
            <Kafelek
              etykieta="Wejścia na formularz"
              wartosc={sumaFormularz}
              opis={`${sumaKasa} przejść do płatności`}
              ton={sumaFormularz > 0 && sumaKasa === 0 ? "uwaga" : "zwykly"}
            />
            <Kafelek
              etykieta="Błędy serwera (5xx)"
              wartosc={suma5xx}
              opis={`${suma4xx} odpowiedzi 4xx — w większości skanery`}
              ton={suma5xx > 0 ? "zly" : "dobry"}
            />
            <Kafelek
              etykieta="Nieudane analizy"
              wartosc={bledneAnalizy}
              opis={`${sprzedaz?.spraw ?? 0} spraw w bazie`}
              ton={bledneAnalizy > 0 ? "zly" : "dobry"}
            />
          </div>

          {/* Ruch */}
          <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 mb-4">
            <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
              <Users size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
              Ruch na witrynie
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-5">
              Liczone z dzienników serwera, bez ciasteczek. Ruch automatów odfiltrowany osobno.
            </p>
            {dni.length ? (
              <Slupki
                dane={dni.map((d) => ({ etykieta: d.dzien, wartosci: [d.odslony, d.goscie] }))}
                serie={["odsłony", "unikalni odwiedzający"]}
                etykietaOsi={`${dni.length} dni`}
              />
            ) : (
              <p className="text-sm text-[var(--color-text-muted)] py-6 text-center">
                Zbieracz statystyk nie zapisał jeszcze danych. Pierwsze podsumowanie powstaje w ciągu 15 minut.
              </p>
            )}
          </section>

          {/* Lejek */}
          <div className="grid lg:grid-cols-2 gap-4 mb-4">
            <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
                <FileText size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
                Lejek sprzedaży
              </h2>
              <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                Od wejścia na witrynę do opłaconej analizy.
              </p>
              <Lejek
                etapy={[
                  { nazwa: "Odsłony witryny", wartosc: dni.reduce((s, d) => s + d.odslony, 0), opis: "wszystkie strony, bez automatów" },
                  { nazwa: "Wejścia na formularz", wartosc: sumaFormularz, opis: "otwarcia strony /zgloszenie" },
                  { nazwa: "Przejścia do płatności", wartosc: sumaKasa, opis: "utworzone sesje Stripe" },
                  { nazwa: "Opłacone", wartosc: platnosci?.oplaconych ?? sprzedaz?.oplaconych ?? 0, opis: "płatności zaksięgowane" },
                ]}
              />
              {sprzedaz?.porzuceniaWgKroku && sprzedaz.porzuceniaWgKroku.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[var(--color-border-subtle)]">
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-2">
                    Gdzie ludzie porzucają formularz
                  </p>
                  <ul className="space-y-1.5">
                    {sprzedaz.porzuceniaWgKroku.map((k) => (
                      <li key={k.krok} className="flex justify-between text-sm">
                        <span>{KROKI[k.krok] ?? `Krok ${k.krok}`}</span>
                        <span className="tabular-nums font-medium">{k.ile}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {sumaKasaBlad > 0 && (
                <p className="mt-4 text-sm text-[var(--color-error)]">
                  {sumaKasaBlad} nieudanych prób utworzenia płatności — sprawdź dziennik aplikacji.
                </p>
              )}
            </section>

            <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
                <CreditCard size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
                Płatności (30 dni)
              </h2>
              {platnosci ? (
                <>
                  <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                    Prosto ze Stripe. Sesja „otwarta" to porzucona kasa, „wygasła" — klient nie wrócił.
                  </p>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <Kafelek etykieta="Opłacone" wartosc={platnosci.oplaconych} ton="dobry" />
                    <Kafelek etykieta="Przychód" wartosc={`${platnosci.kwota_oplacona_zl} zł`} />
                    <Kafelek etykieta="Porzucone (otwarte)" wartosc={platnosci.otwartych} ton={platnosci.otwartych > 0 ? "uwaga" : "zwykly"} />
                    <Kafelek etykieta="Wygasłe" wartosc={platnosci.wygaslych} ton={platnosci.wygaslych > 0 ? "uwaga" : "zwykly"} />
                  </div>
                  {platnosci.ostatnie.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                            <th className="pb-2 font-medium">Data</th>
                            <th className="pb-2 font-medium">Kwota</th>
                            <th className="pb-2 font-medium">Stan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {platnosci.ostatnie.slice(0, 8).map((s) => (
                            <tr key={s.id} className="border-t border-[var(--color-border-subtle)]">
                              <td className="py-2">{data(s.utworzona)}</td>
                              <td className="py-2 tabular-nums">{s.kwota_zl} zł</td>
                              <td className="py-2">
                                <span className={s.payment_status === "paid" ? "text-[var(--color-brand-primary)]" : "text-[var(--color-text-muted)]"}>
                                  {s.payment_status === "paid" ? "opłacona" : s.status === "expired" ? "wygasła" : "otwarta"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6">
                  Brak połączenia ze Stripe — sprawdź klucz w środowisku aplikacji.
                </p>
              )}
            </section>
          </div>

          {/* Sprawy i błędy */}
          <div className="grid lg:grid-cols-2 gap-4 mb-4">
            <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <h2 className="text-lg font-bold font-display mb-5 flex items-center gap-2">
                <FileText size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
                Sprawy w bazie
              </h2>
              {sprzedaz ? (
                <>
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <Kafelek etykieta="Wszystkie" wartosc={sprzedaz.spraw} />
                    <Kafelek etykieta="Opłacone" wartosc={sprzedaz.oplaconych} ton="dobry" />
                    <Kafelek etykieta="Bez płatności" wartosc={sprzedaz.bezPlatnosci} ton={sprzedaz.bezPlatnosci > 0 ? "uwaga" : "zwykly"} />
                    <Kafelek etykieta="Porzucone formularze" wartosc={sprzedaz.porzucone} ton={sprzedaz.porzucone > 0 ? "uwaga" : "zwykly"} />
                  </div>
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-2">Wg statusu</p>
                  <ul className="space-y-1.5 mb-4">
                    {Object.entries(sprzedaz.wgStatusu).map(([k, v]) => (
                      <li key={k} className="flex justify-between text-sm">
                        <span>{ETYKIETY_STATUSU[k] || k}</span>
                        <span className="tabular-nums font-medium">{v}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] mb-2">Wg pakietu</p>
                  <ul className="space-y-1.5">
                    {Object.entries(sprzedaz.wgPakietu).map(([k, v]) => (
                      <li key={k} className="flex justify-between text-sm">
                        <span>{k}</span>
                        <span className="tabular-nums font-medium">{v}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6">Brak połączenia z bazą spraw.</p>
              )}
            </section>

            <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
                <AlertTriangle size={18} className="text-[var(--color-brand-primary)]" aria-hidden="true" />
                Błędy i szum
              </h2>
              <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                Adresy zwracające błąd. Wpisy w rodzaju <code className="text-xs">/wp-admin</code> to skanery, nie usterki.
              </p>
              {ruch?.top_bledy?.length ? (
                <ul className="space-y-1.5">
                  {ruch.top_bledy.slice(0, 12).map(([sciezka, n]) => {
                    const piecset = sciezka.startsWith("5");
                    return (
                      <li key={sciezka} className="flex justify-between gap-3 text-sm">
                        <span className={`truncate font-mono text-xs ${piecset ? "text-[var(--color-error)]" : "text-[var(--color-text-secondary)]"}`}>
                          {sciezka}
                        </span>
                        <span className="tabular-nums font-medium shrink-0">{n}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6 flex items-center gap-2">
                  <ServerCrash size={15} /> Brak zarejestrowanych błędów.
                </p>
              )}
            </section>
          </div>

          {/* Najczęstsze strony i źródła */}
          <div className="grid lg:grid-cols-2 gap-4">
            <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <h2 className="text-lg font-bold font-display mb-5">Najczęściej odwiedzane</h2>
              {ruch?.top_strony?.length ? (
                <ul className="space-y-1.5">
                  {ruch.top_strony.slice(0, 12).map(([s, n]) => (
                    <li key={s} className="flex justify-between gap-3 text-sm">
                      <span className="truncate font-mono text-xs text-[var(--color-text-secondary)]">{s}</span>
                      <span className="tabular-nums font-medium shrink-0">{n}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6">Brak danych.</p>
              )}
            </section>

            <section className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
              <h2 className="text-lg font-bold font-display mb-5">Skąd przychodzą</h2>
              {ruch?.top_odsylajacy?.length ? (
                <ul className="space-y-1.5">
                  {ruch.top_odsylajacy.slice(0, 12).map(([s, n]) => (
                    <li key={s} className="flex justify-between gap-3 text-sm">
                      <span className="truncate text-xs text-[var(--color-text-secondary)]">{s}</span>
                      <span className="tabular-nums font-medium shrink-0">{n}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--color-text-muted)] py-6">
                  Brak odnotowanych źródeł zewnętrznych — ruch wchodzi wprost albo z wyszukiwarki bez przekazania adresu.
                </p>
              )}
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
