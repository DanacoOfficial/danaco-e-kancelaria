// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Pytania z cennika: jedna tablica dla widoku (page.tsx) i danych strukturalnych FAQPage (layout.tsx).
import type { FAQItem } from "@/types";
import { ROZBUDOWA_ANALIZY, planPoId } from "@/data/plans";

const STANDARD = planPoId("standard").name;
const PISMO = planPoId("pro").name;
const KOMPLEKSOWA = planPoId("pakiet-sprawy").name;

export const pricingFaq: FAQItem[] = [
  {
    q: `Czym różni się „${STANDARD}” od „${PISMO}”?`,
    a: `„${STANDARD}” to analiza ze strategią: rejestr niespójności, warianty A/B/C i dekonstrukcja stanowiska przeciwnika. „${PISMO}” to analiza podstawowa plus pismo procesowe w PDF z petitum, uzasadnieniem i wnioskami dowodowymi. Strategię i pismo razem znajdziesz w pakiecie „${KOMPLEKSOWA}”.`,
  },
  {
    q: "Czy muszę wybrać pakiet przed wgraniem dokumentów?",
    a: "Nie. Wybierasz pakiet w ostatnim kroku formularza — po opisaniu sprawy i wgraniu dokumentów. Przed zapłatą widzisz cenę netto, kwotę VAT 23% i cenę brutto do zapłaty. Możesz też dodać rozszerzenie Lex Boost lub Lex Boost+ na tym samym ekranie.",
  },
  {
    q: "Co to jest Rozbudowa analizy i kiedy jej używać?",
    a: `Rozbudowa to mechanizm powrotu do platformy przy każdym nowym dokumencie lub zmianie stanu sprawy — za ${ROZBUDOWA_ANALIZY.price} zł netto, bez zamawiania pełnej analizy od nowa. Platforma pamięta kontekst poprzedniej analizy. Dostępna dla wszystkich pakietów płatnych przez link w e-mailu z wynikami.`,
  },
  {
    q: "Co jeśli mam więcej niż jeden dokument?",
    a: "W jednym zgłoszeniu możesz dołączyć wiele dokumentów dotyczących sprawy; cena zależy od pakietu, nie od liczby plików. Do zakończonej sprawy kolejne pisma dodasz Rozbudową analizy.",
  },
  {
    q: "Jaki jest zakres usługi?",
    a: "Kancelaria pomocy prawnej online przygotowuje analizę prawną sprawy, wskazuje terminy i ryzyka, a w pakietach z pismem — projekt pisma procesowego w formacie PDF. Zastępstwo procesowe nie jest częścią oferty.",
  },
];
