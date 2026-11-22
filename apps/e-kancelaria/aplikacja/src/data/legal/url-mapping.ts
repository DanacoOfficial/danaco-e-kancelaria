// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Mapping URL prawnych → klucz w `legalContent` + metadata SEO.
 *
 * Każda strona z tej mapy ma:
 * - osobny URL (publiczny, indeksowalny przez Google)
 * - tytuł + meta description per URL
 * - dostęp do tej samej treści markdown co modal LegalHub
 *
 * Powód osobnego pliku: łatwo dodać/usunąć stronę, sitemap i footer odczytują tę mapę.
 */

export interface LegalUrlEntry {
  /** URL slug (po stronie pierwszego segmentu, np. /regulamin) */
  url: string;
  /** klucz w legalContent (markdown source) */
  panelKey: string;
  /** tytuł H1 + <title> */
  title: string;
  /** meta description */
  description: string;
  /** breadcrumb label */
  breadcrumbLabel: string;
  /** sitemap priority */
  priority: number;
}

export const LEGAL_URLS: LegalUrlEntry[] = [
  {
    url: "regulamin",
    panelKey: "regulamin",
    title: "Regulamin świadczenia usług",
    description:
      "Regulamin e-kancelaria.app: zasady korzystania z platformy pomocy prawnej online, prawa i obowiązki użytkownika, reklamacje, odstąpienie od umowy.",
    breadcrumbLabel: "Regulamin",
    priority: 0.7,
  },
  {
    url: "polityka-prywatnosci",
    panelKey: "prywatnosc",
    title: "Polityka prywatności",
    description:
      "Polityka prywatności e-kancelaria.app: jak przetwarzamy dane osobowe zgodnie z RODO, podstawy prawne, prawa użytkownika, kontakt w sprawie danych.",
    breadcrumbLabel: "Polityka prywatności",
    priority: 0.7,
  },
  {
    url: "owu",
    panelKey: "owu",
    title: "Ogólne Warunki Umowy (OWU)",
    description:
      "Ogólne Warunki Umowy zawieranej za pośrednictwem platformy e-kancelaria.app. Treść umowy, charakter usługi, granice odpowiedzialności, zwroty.",
    breadcrumbLabel: "OWU",
    priority: 0.6,
  },
  {
    url: "polityka-cookies",
    panelKey: "cookies",
    title: "Polityka cookies",
    description:
      "Polityka cookies e-kancelaria.app. Jakie pliki cookies używamy, w jakim celu, jak nimi zarządzać oraz jak wycofać zgodę.",
    breadcrumbLabel: "Polityka cookies",
    priority: 0.5,
  },
  {
    url: "rodo",
    panelKey: "rodo",
    title: "Klauzula RODO",
    description:
      "Klauzula informacyjna RODO. Administrator danych, podstawa przetwarzania, okres retencji, prawa osoby której dane dotyczą — pełna treść.",
    breadcrumbLabel: "Klauzula RODO",
    priority: 0.6,
  },
  {
    url: "kontakt",
    panelKey: "kontakt",
    title: "Kontakt",
    description:
      "Kontakt z e-kancelaria.app: email, adres pocztowy, dane rejestrowe spółki. Pomoc techniczna, reklamacje, odstąpienie od umowy.",
    breadcrumbLabel: "Kontakt",
    priority: 0.7,
  },
  {
    url: "odstapienie-od-umowy",
    panelKey: "odstapienie",
    title: "Odstąpienie od umowy",
    description:
      "Prawo odstąpienia od umowy zawartej na odległość. Termin 14 dni, formularz, wyjątki dla treści cyfrowych — pełna informacja konsumencka.",
    breadcrumbLabel: "Odstąpienie od umowy",
    priority: 0.6,
  },
  {
    url: "reklamacje",
    panelKey: "polityka-reklamacji",
    title: "Polityka reklamacji",
    description:
      "Jak złożyć reklamację dotyczącą usługi e-kancelaria.app. Formularz, terminy rozpatrzenia, niezgodność z umową.",
    breadcrumbLabel: "Reklamacje",
    priority: 0.6,
  },
  {
    url: "ochrona-danych",
    panelKey: "ochrona",
    title: "Ochrona danych",
    description:
      "Środki techniczne i organizacyjne ochrony danych w e-kancelaria.app: szyfrowanie transmisji i danych w spoczynku, lokalizacja przetwarzania, kontrola dostępu.",
    breadcrumbLabel: "Ochrona danych",
    priority: 0.5,
  },
  {
    url: "licencja",
    panelKey: "licencja",
    title: "Licencja na materiały",
    description:
      "Zakres licencji udzielanej Użytkownikowi na materiały otrzymane w ramach usługi e-kancelaria.app. Pola eksploatacji, ograniczenia.",
    breadcrumbLabel: "Licencja",
    priority: 0.5,
  },
  {
    url: "prawa-autorskie",
    panelKey: "prawa",
    title: "Prawa autorskie",
    description:
      "Prawa autorskie e-kancelaria.app: własność intelektualna platformy, ochrona analizy, znak towarowy Danaco Core.",
    breadcrumbLabel: "Prawa autorskie",
    priority: 0.5,
  },
];

export const LEGAL_URLS_BY_SLUG: Record<string, LegalUrlEntry> = Object.fromEntries(
  LEGAL_URLS.map((e) => [e.url, e]),
);
