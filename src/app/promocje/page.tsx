import Link from "next/link";
import { ArrowRight, Sparkles, Gift, Trophy, Mail, ShieldCheck, Clock } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function PromocjePage() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        {/* ── HERO ─────────────────────────────────────────────────────── */}
        <section className="relative bg-[var(--color-bg-hero)] overflow-hidden pt-32 pb-20">
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, #AE8A38 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-[var(--color-brand-primary)]/10 blur-[140px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[var(--color-brand-gold)]/5 blur-[100px] pointer-events-none" />

          <div className="relative mx-auto max-w-[var(--container-wide)] px-6">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-px bg-[var(--color-brand-gold)]/60" />
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-brand-gold)]">
                  Program lojalnościowy
                </p>
              </div>

              <h1
                className="font-bold leading-[1.0] mb-5 text-[var(--color-text-light)] font-display"
                style={{ fontSize: "clamp(3rem, 6vw, 5.5rem)" }}
              >
                Pierwsza analiza za darmo.
                <br />
                <span className="text-[var(--color-brand-gold)]">Co piąta — za pół ceny.</span>
              </h1>

              <p className="text-lg text-[var(--color-text-light-secondary)] leading-relaxed mb-10 max-w-xl">
                Bez subskrypcji, bez punktów do zbierania. Zniżki naliczają się automatycznie,
                gdy wracasz ze sprawą.
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href="/zgloszenie?pakiet=demo"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-bold text-base hover:bg-[var(--color-brand-gold-hover)] transition-colors shadow-lg"
                >
                  Zamów darmowe demo
                  <ArrowRight size={18} />
                </Link>
                <Link
                  href="/cennik"
                  className="text-sm font-semibold text-[var(--color-text-light-muted)] hover:text-[var(--color-text-light)] transition-colors underline underline-offset-4 decoration-white/20"
                >
                  Zobacz cennik →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3 benefity */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 pt-20 pb-16">
          <div className="grid md:grid-cols-3 gap-4">
            {/* Demo */}
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <div className="inline-flex w-12 h-12 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
                <Gift className="text-[var(--color-brand-primary)]" size={22} />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold font-display mb-3">Demo za 0 zł</h2>
              <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                Sprawdź platformę na własnej sprawie — bez płatności, bez karty.
                Analiza skrócona (ale realna, nie bajeczka marketingowa) wysyłana na email.
              </p>
              <ul className="text-xs text-[var(--color-text-muted)] space-y-1.5 mb-4">
                <li>✓ Prawdziwa diagnoza na Twoich dokumentach</li>
                <li>✓ Rekomendacja kierunku działania</li>
                <li>✓ Wynik w 15 minut od wysyłki</li>
              </ul>
              <p className="text-xs text-[var(--color-text-muted)]">
                Wymaga: email + akceptacja regulaminu + zapis na newsletter
                (z którego wypisujesz się jednym kliknięciem).
              </p>
            </div>

            {/* 50% */}
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-brand-primary)]/30 p-6 relative">
              <span className="absolute -top-2 left-6 px-2 py-0.5 rounded-full bg-[var(--color-brand-primary)] text-white text-[10px] font-semibold uppercase tracking-wide">
                Piąta sprawa
              </span>
              <div className="inline-flex w-12 h-12 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
                <Sparkles className="text-[var(--color-brand-primary)]" size={22} />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold font-display mb-3">−50% za co 5. sprawę</h2>
              <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                Po 4 opłaconych sprawach 5. dostajesz za pół ceny.
                Zniżka nalicza się automatycznie przy płatności.
              </p>
              <ul className="text-xs text-[var(--color-text-muted)] space-y-1.5">
                <li>✓ Działa dla każdego pakietu (99–449 zł)</li>
                <li>✓ Łączy się z dodatkami Lex Boost</li>
                <li>✓ Bez limitu czasowego — dopóki masz aktywne konto</li>
              </ul>
            </div>

            {/* 100% */}
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
              <div className="inline-flex w-12 h-12 rounded-full bg-[var(--color-brand-50)] items-center justify-center mb-4">
                <Trophy className="text-[var(--color-brand-primary)]" size={22} />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold font-display mb-3">10. sprawa za 1 zł</h2>
              <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                Po 9 opłaconych sprawach 10. dostajesz za symboliczną złotówkę — niezależnie od pakietu.
                Potem cykl zaczyna się od nowa — kolejna 5. znów za pół, kolejna 10. znów za 1 zł.
              </p>
              <ul className="text-xs text-[var(--color-text-muted)] space-y-1.5">
                <li>✓ Działa dla każdego pakietu — nawet Pakiet Sprawy (449 zł → 1 zł)</li>
                <li>✓ Aktywne jeśli logowałeś się w ostatnich 12 miesiącach</li>
                <li>✓ Widzisz licznik w panelu — wiesz, ile Ci zostało</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Jak to działa */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 pb-16">
          <h2 className="text-2xl md:text-3xl font-bold font-display mb-8 text-center">
            Jak to działa w praktyce
          </h2>
          <ol className="space-y-4">
            {[
              {
                n: "1",
                title: "Zamawiasz pierwszą sprawę (albo darmowe demo)",
                desc: "Po pierwszej płatności automatycznie zakładamy Ci konto. Logowanie bez hasła — tylko link wysyłany na email.",
              },
              {
                n: "2",
                title: "Wracasz, gdy pojawia się kolejna sprawa",
                desc: "Nie ma subskrypcji. Nie płacisz, jeśli nie potrzebujesz. Liczy się każda opłacona sprawa na tym samym emailu.",
              },
              {
                n: "3",
                title: "5. sprawa — cena spada o połowę",
                desc: "Zniżka pojawia się automatycznie przy checkoucie. Dla pakietu Standard (179 zł) płacisz 89,50 zł. Bez kuponów, bez kodów.",
              },
              {
                n: "4",
                title: "10. sprawa — tylko 1 zł",
                desc: "Symboliczna złotówka zamiast pełnej ceny pakietu. Potem licznik resetuje się i cykl zaczyna się od nowa — kolejna 5. za połowę, kolejna 10. znów za 1 zł.",
              },
            ].map((step) => (
              <li
                key={step.n}
                className="flex gap-4 p-6 rounded-[var(--radius-card)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]"
              >
                <span className="flex-shrink-0 w-11 h-11 rounded-full bg-[var(--color-brand-primary)] text-white font-bold flex items-center justify-center text-lg">
                  {step.n}
                </span>
                <div>
                  <h3 className="text-xl md:text-2xl font-semibold font-display text-[var(--color-text-primary)] mb-2">{step.title}</h3>
                  <p className="text-sm md:text-base text-[var(--color-text-secondary)]">{step.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 pb-16">
          <h2 className="text-2xl md:text-3xl font-bold font-display mb-8 text-center">
            Szczegóły i drobny druk
          </h2>
          <div className="space-y-3">
            {[
              {
                q: "Czy to subskrypcja? Muszę płacić co miesiąc?",
                a: "Nie. Płacisz tylko za konkretną sprawę, którą zgłaszasz. Konto i program lojalnościowy nic nie kosztują i nic się nie nalicza, kiedy nie korzystasz.",
              },
              {
                q: "Co jeśli przez rok nie będę miał sprawy?",
                a: "Konto zostaje, historia spraw zostaje. Program lojalnościowy jest aktywny, jeśli logowałeś się w ostatnich 12 miesiącach — kliknięcie w link logowania resetuje ten timer.",
              },
              {
                q: "Czy zniżka -50% łączy się z dodatkami?",
                a: "Tak. Rabat jest liczony od całej kwoty w koszyku — pakiet + dodatki Lex Boost + ewentualne przekroczenie limitu stron.",
              },
              {
                q: "Co dokładnie dostaję w demo za 0 zł?",
                a: "Skróconą analizę Twojej sprawy — diagnoza ryzyk, rekomendacja kierunku, wskazówka czy warto składać pismo. Nie dostaniesz gotowego pisma procesowego ani pełnej strategii A/B/C (to w pakietach 179 zł+). Demo wymaga akceptacji regulaminu i zapisu na newsletter — z newslettera wypisujesz się jednym kliknięciem w stopce każdej wiadomości.",
              },
              {
                q: "Czy mogę z konta zrezygnować?",
                a: "Tak, w każdej chwili. Konto można usunąć mailem na support@e-kancelaria.app — wraz z historią spraw, zgodnie z RODO.",
              },
              {
                q: "Czy 10. sprawa za 1 zł obejmuje pakiet Pakiet Sprawy (449 zł)?",
                a: "Tak. Każda 10. sprawa w cyklu kosztuje symboliczną złotówkę niezależnie od pakietu — nawet Pakiet Sprawy (449 zł) dostajesz wtedy za 1 zł.",
              },
            ].map((item, i) => (
              <details
                key={i}
                className="group bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] overflow-hidden"
              >
                <summary className="px-5 py-4 cursor-pointer font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-2)] transition-colors list-none flex justify-between items-center gap-3">
                  <span>{item.q}</span>
                  <span className="text-[var(--color-text-muted)] text-lg group-open:rotate-45 transition-transform leading-none">
                    +
                  </span>
                </summary>
                <p className="px-5 pb-4 text-sm text-[var(--color-text-secondary)] border-t border-[var(--color-border-subtle)] pt-3">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Zaufanie */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 pb-16">
          <div className="grid md:grid-cols-3 gap-4 text-center">
            {[
              { icon: Mail, title: "Bez hasła", desc: "Logujesz się linkiem z maila. Nie musisz nic pamiętać." },
              { icon: ShieldCheck, title: "Szyfrowanie AES-256", desc: "Twoje dokumenty są bezpieczne. Zgodność z RODO." },
              { icon: Clock, title: "Wynik w 15 minut", desc: "Także w nocy, w weekendy, w święta. Platforma nie ma godzin pracy." },
            ].map((item, i) => (
              <div key={i} className="p-5 rounded-[var(--radius-card)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                <item.icon className="mx-auto text-[var(--color-brand-primary)] mb-3" size={22} />
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-xs text-[var(--color-text-secondary)]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[var(--container-wide)] px-6 pb-20 md:pb-24 text-center">
          <div className="bg-[var(--color-brand-primary)] rounded-[var(--radius-card)] p-8 md:p-12 text-white">
            <h2 className="text-2xl md:text-3xl font-bold font-display mb-3">
              Zacznij od darmowego demo
            </h2>
            <p className="text-sm md:text-base text-white/90 mb-6 max-w-xl mx-auto">
              Sprawdź, jak platforma rozumie Twoją sprawę. Bez płatności, bez karty, bez zobowiązań.
              Wynik dostaniesz w 15 minut na email.
            </p>
            <Link
              href="/zgloszenie?pakiet=demo"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[var(--radius-button)] bg-white text-[var(--color-brand-primary)] text-sm font-semibold hover:bg-white/90 transition-colors"
            >
              Zamów demo za 0 zł <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
