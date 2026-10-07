import Kreator from "./Kreator";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";

/**
 * Strona zamówienia analizy.
 *
 * Sam kreator jest komponentem klienckim — bez tego opakowania Googlebot
 * widział tu 241 słów i żadnego nagłówka, przez co strona była wykluczona
 * tagiem `noindex`, mimo że jest celem około sześćdziesięciu odsyłaczy
 * z całej witryny. Treść poniżej renderuje się po stronie serwera: daje
 * robotowi czym się zająć, a człowiekowi — odpowiedź na pytania, które
 * zadaje sobie tuż przed wypełnieniem formularza.
 */

const KROKI = [
  {
    numer: "01",
    tytul: "Opisz sprawę",
    tresc:
      "Wybierasz rodzaj sprawy i odpowiadasz na pytania własnymi słowami. Możesz dołączyć pismo z sądu, umowę albo wezwanie do zapłaty. Nie musisz znać przepisów ani nazw procedur.",
  },
  {
    numer: "02",
    tytul: "Wybierz pakiet",
    tresc:
      "Od 149 zł za analizę sytuacji po 549 zł za komplet z pismem procesowym i mapą sprawy. Jedna opłata, bez abonamentu. Przykładowy wynik obejrzysz bezpłatnie na stronie „Przykład analizy”.",
  },
  {
    numer: "03",
    tytul: "Odbierz wynik",
    tresc:
      "Do 15 minut od zapłaty dostajesz analizę z podstawami prawnymi i orzecznictwem, strategię działania krok po kroku, a w wyższych pakietach gotowe pismo w PDF.",
  },
];

const PYTANIA = [
  {
    pytanie: "Ile trwa przygotowanie analizy?",
    odpowiedz:
      "Zwykle kilka minut, najpóźniej do piętnastu od zaksięgowania płatności. Pakiety z pismem procesowym trwają dłużej niż sama analiza, bo dokument powstaje od zera pod Twoją sprawę.",
  },
  {
    pytanie: "Czy to zastępuje adwokata?",
    odpowiedz:
      "Nie. Analizę przygotowuje system sztucznej inteligencji na bazie prawa Danaco LEX. To nie jest porada prawna i nie zastępuje adwokata ani radcy prawnego. Jeżeli sprawa jest pilna — zatrzymanie, areszt, termin sądowy w ciągu 48 godzin — skontaktuj się z pełnomocnikiem.",
  },
  {
    pytanie: "Jakie dokumenty mam dołączyć?",
    odpowiedz:
      "To, co dotyczy sprawy: pismo z sądu, nakaz zapłaty, umowę, wezwanie, korespondencję. Im więcej materiału, tym konkretniejsza analiza. Limit stron i wielkości plików zależy od pakietu i jest podany przy każdym z nich.",
  },
  {
    pytanie: "Jak mogę zapłacić?",
    odpowiedz:
      "Kartą, BLIK-iem, Google Pay lub Apple Pay. Płatność obsługuje Stripe. To jedna opłata — bez abonamentu i bez ukrytych kosztów.",
  },
  {
    pytanie: "Co dostaję w wyniku?",
    odpowiedz:
      "Pełną analizę sytuacji z podstawami prawnymi i orzecznictwem, ocenę ryzyk, terminy procesowe i strategię działania. W pakietach wyższych dodatkowo gotowe pismo procesowe w formacie PDF.",
  },
  {
    pytanie: "Czy moje dane są bezpieczne?",
    odpowiedz:
      "Połączenie jest szyfrowane (TLS 1.3), a dane w usługach Cloudflare — w spoczynku (AES-256). Aplikacja działa na serwerach w UE, a treść zgłoszenia trafia do modelu językowego Claude (Anthropic, USA) wyłącznie na potrzeby analizy. Danych nie sprzedajemy. Kopię danych i usunięcie konta obsługujesz sam w panelu.",
  },
];

export default function StronaZgloszenia() {
  const schemat = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: PYTANIA.map((p) => ({
      "@type": "Question",
      name: p.pytanie,
      acceptedAnswer: { "@type": "Answer", text: p.odpowiedz },
    })),
  };

  return (
    <>
      <BreadcrumbJsonLd elementy={[{ name: "Zgłoszenie sprawy", url: "/zgloszenie" }]} />
      <Kreator />

      <section className="bg-[var(--color-bg-page)] border-t border-[var(--color-border-subtle)] py-16">
        <div className="mx-auto max-w-5xl px-6">
          <h1 className="text-3xl md:text-4xl font-bold font-display mb-3">
            Analiza prawna online — złóż zgłoszenie
          </h1>
          <p className="text-[var(--color-text-secondary)] max-w-2xl mb-12 leading-relaxed">
            Opisz sprawę własnymi słowami, dołącz dokumenty i wybierz zakres analizy.
            Wynik dostaniesz do piętnastu minut od zapłaty — z podstawami prawnymi,
            orzecznictwem i konkretnym planem działania. Bez wizyty, bez umawiania
            terminu, o każdej porze.
          </p>

          <h2 className="text-2xl font-bold font-display mb-6">Jak przebiega zgłoszenie</h2>
          <ol className="grid gap-5 md:grid-cols-3 mb-14 list-none">
            {KROKI.map((k) => (
              <li
                key={k.numer}
                className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6"
              >
                <span className="block text-sm font-mono text-[var(--color-brand-gold)] mb-2">{k.numer}</span>
                <h3 className="font-semibold mb-2">{k.tytul}</h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{k.tresc}</p>
              </li>
            ))}
          </ol>

          <h2 className="text-2xl font-bold font-display mb-6">Najczęstsze pytania przed zamówieniem</h2>
          <div className="grid gap-4 md:grid-cols-2 max-w-5xl">
            {PYTANIA.map((p) => (
              <div
                key={p.pytanie}
                className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-5"
              >
                <h3 className="font-semibold mb-2">{p.pytanie}</h3>
                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{p.odpowiedz}</p>
              </div>
            ))}
          </div>

          <p className="text-sm text-[var(--color-text-muted)] mt-10 max-w-3xl leading-relaxed">
            Analizę przygotowuje system sztucznej inteligencji na bazie prawa Danaco LEX.
            Nie jest to porada prawna w rozumieniu przepisów o świadczeniu pomocy prawnej
            i nie zastępuje adwokata ani radcy prawnego.
          </p>
        </div>
      </section>

      <script
        type="application/ld+json"
        // Dane strukturalne pytań — pochodzą wyłącznie ze stałej powyżej.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemat) }}
      />
    </>
  );
}
