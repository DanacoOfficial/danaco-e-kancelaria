// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { LegalPanel } from "@/types";

export const legalPanels: LegalPanel[] = [
  // Dokumenty prawne — od najważniejszego
  { id: "regulamin", label: "Regulamin", group: "legal" },
  { id: "owu", label: "OWU", group: "legal" },
  { id: "prywatnosc", label: "Polityka prywatności", group: "legal" },
  { id: "cookies", label: "Polityka cookies", group: "legal" },
  { id: "rodo", label: "Klauzula RODO", group: "legal" },
  { id: "ochrona", label: "Ochrona danych", group: "legal" },
  { id: "prawa", label: "Prawa autorskie", group: "legal" },
  { id: "licencja", label: "Licencja", group: "legal" },
  { id: "odstapienie", label: "Odstąpienie od umowy", group: "legal" },
  { id: "polityka-reklamacji", label: "Polityka reklamacji", group: "legal" },
  { id: "newsletter", label: "Polityka newslettera", group: "legal" },
  // Informacje — logiczny flow użytkownika
  { id: "o-nas", label: "O nas", group: "info" },
  { id: "jak-to-dziala", label: "Jak to działa", group: "info" },
  { id: "jakie-sprawy", label: "Jakie sprawy", group: "info" },
  { id: "jak-zglosic", label: "Jak zgłosić", group: "info" },
  { id: "analiza", label: "Analiza", group: "info" },
  { id: "cennik", label: "Cennik", group: "info" },
  // FAQ
  { id: "faq-usluga", label: "O usłudze", group: "faq" },
  { id: "faq-cennik", label: "Cennik i płatności", group: "faq" },
  { id: "faq-analiza", label: "Analiza i wynik", group: "faq" },
  { id: "faq-sprawy", label: "Rodzaje spraw", group: "faq" },
  { id: "faq-bezpieczenstwo", label: "Bezpieczeństwo i prywatność", group: "faq" },
  { id: "faq-prawne", label: "Kwestie prawne", group: "faq" },
  // FAQ B2B — Danaco Core
  { id: "faq-b2b-platforma", label: "O platformie", group: "faq-b2b" },
  { id: "faq-b2b-diagnostyka", label: "Diagnostyka", group: "faq-b2b" },
  { id: "faq-b2b-paragraf", label: "Pan Paragraf", group: "faq-b2b" },
  { id: "faq-b2b-narzedzia", label: "Narzędzia", group: "faq-b2b" },
  { id: "faq-b2b-bezpieczenstwo", label: "Bezpieczeństwo", group: "faq-b2b" },
  { id: "faq-b2b-cennik", label: "Cennik i wdrożenie", group: "faq-b2b" },
  { id: "szyfrowanie", label: "Szyfrowanie", group: "info" },
  { id: "serwery", label: "Lokalizacja danych", group: "info" },
  { id: "kontakt", label: "Kontakt", group: "info" },
  { id: "dla-kancelarii", label: "Dla kancelarii", group: "info" },
  { id: "kariera", label: "Kariera", group: "info" },
];
