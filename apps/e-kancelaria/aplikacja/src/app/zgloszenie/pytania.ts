// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { CZAS_ANALIZY, OPIS_CZASU_ANALIZY } from "@/data/czas-realizacji";
import { METODY_PLATNOSCI_ZDANIE } from "@/data/metody-platnosci";

// Pytania pod kreatorem (treść widoczna też dla robotów i w danych strukturalnych FAQPage).
export const PYTANIA = [
  {
    pytanie: "Ile trwa przygotowanie analizy?",
    odpowiedz:
      `${OPIS_CZASU_ANALIZY} ${CZAS_ANALIZY.opoznienie}`,
  },
  {
    pytanie: "Na jakiej podstawie przygotowywana jest analiza?",
    odpowiedz:
      "Analizę przygotowuje silnik analityczny platformy na bazie prawa Danaco LEX, z powołaniem na przepisy i orzecznictwo. Gdy w sprawie biegnie krótki termin, na przykład sądowy w ciągu 48 godzin, należy złożyć zgłoszenie niezwłocznie.",
  },
  {
    pytanie: "Jakie dokumenty mam dołączyć?",
    odpowiedz:
      "To, co dotyczy sprawy: pismo z sądu, nakaz zapłaty, umowę, wezwanie, korespondencję. Im więcej materiału, tym konkretniejsza analiza. Jeden plik może mieć do 20 MB, a liczba plików nie jest ograniczona.",
  },
  {
    pytanie: "Jak mogę zapłacić?",
    odpowiedz:
      `Do wyboru: ${METODY_PLATNOSCI_ZDANIE}. Płatność obsługuje Stripe. To jedna opłata — bez abonamentu i bez ukrytych kosztów.`,
  },
  {
    pytanie: "Co dostaję w wyniku?",
    odpowiedz:
      "Analizę sytuacji z podstawami prawnymi, ocenę ryzyk, terminy procesowe i rekomendowane kroki. Zakres zależy od pakietu: strategia, orzecznictwo z sygnaturami i gotowe pismo procesowe w PDF są w pakietach wyższych — szczegóły znajdziesz na stronie Cennik i w opisie każdego pakietu.",
  },
  {
    pytanie: "Czy moje dane są bezpieczne?",
    odpowiedz:
      "Połączenie jest szyfrowane (TLS 1.3), a dane w usługach Cloudflare — w spoczynku (AES-256). Aplikacja działa na serwerach w UE, a treść zgłoszenia trafia do zaufanego dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych, wyłącznie na potrzeby analizy. Danych nie sprzedajemy. Kopię danych i usunięcie konta obsługujesz sam w panelu.",
  },
];
