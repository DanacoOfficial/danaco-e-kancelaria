import Kreator from "./Kreator";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import { CZAS_ANALIZY, HASLO_CZASU_ANALIZY, KROTKO_CZAS_ANALIZY, OPIS_CZASU_ANALIZY, POCZATEK_LICZENIA } from "@/data/czas-realizacji";

// Strona zamówienia analizy. Kreator jest komponentem klienckim; treść pod nim renderuje się po stronie serwera
// (opis przebiegu i pytania przed zamówieniem), bo bez niej Googlebot widział 241 słów i żadnego nagłówka.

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
      "Od 149 zł netto za analizę sytuacji po 549 zł netto za komplet z pismem procesowym i mapą sprawy. Jedna opłata, bez abonamentu. Przykładowy wynik obejrzysz bezpłatnie na stronie „Przykład analizy”.",
  },
  {
    numer: "03",
    tytul: "Odbierz wynik",
    tresc:
      `${HASLO_CZASU_ANALIZY} ${POCZATEK_LICZENIA}: dostajesz analizę z podstawami prawnymi, w wyższych pakietach także strategię działania, orzecznictwo i gotowe pismo w PDF.`,
  },
];

const PYTANIA = [
  {
    pytanie: "Ile trwa przygotowanie analizy?",
    odpowiedz:
      `${OPIS_CZASU_ANALIZY} ${CZAS_ANALIZY.opoznienie}`,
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
      <Kreator>
        <section className="mt-16 bg-[var(--color-bg-page)] border-t border-[var(--color-border-subtle)] pt-16">
          <div className="mx-auto max-w-5xl px-6">
            <h1 className="text-3xl md:text-4xl font-bold font-display mb-3">
              Analiza prawna online — złóż zgłoszenie
            </h1>
            <p className="text-[var(--color-text-secondary)] max-w-2xl mb-12 leading-relaxed">
              Opisz sprawę własnymi słowami, dołącz dokumenty i wybierz zakres analizy.
              Wynik dostaniesz {KROTKO_CZAS_ANALIZY} {POCZATEK_LICZENIA} — z podstawami prawnymi
              i konkretnym planem działania w zakresie wybranego pakietu. Bez wizyty, bez umawiania
              terminu, o każdej porze.
            </p>
  
            <h2 className="text-2xl font-bold font-display mb-6">Jak przebiega zgłoszenie</h2>
            <ol className="grid gap-5 md:grid-cols-3 mb-14 list-none">
              {KROKI.map((k) => (
                <li
                  key={k.numer}
                  className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6"
                >
                  <span className="block text-sm font-mono text-[var(--color-brand-gold-ink)] mb-2">{k.numer}</span>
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
      </Kreator>

      <script
        type="application/ld+json"
        // Dane strukturalne pytań — pochodzą wyłącznie ze stałej powyżej.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemat) }}
      />
    </>
  );
}
