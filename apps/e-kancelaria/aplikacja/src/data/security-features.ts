// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { SecurityFeature } from "@/types";

export const trustBarItems: string[] = [
  "Połączenie szyfrowane TLS 1.3",
  "Dane w Cloudflare szyfrowane AES-256",
  "Aplikacja na serwerach w UE",
  "Usunięcie danych na żądanie",
  "Bez sprzedaży danych",
];

export const securityFeatures: SecurityFeature[] = [
  {
    emoji: "\ud83d\udd10",
    title: "Szyfrowanie połączeń i danych",
    desc: "Połączenie szyfrowane TLS 1.3; zgłoszenia i pliki w usługach Cloudflare szyfrowane w spoczynku (AES-256)",
  },
  {
    emoji: "\ud83c\uddea\ud83c\uddfa",
    title: "Aplikacja na serwerach w UE",
    desc: "Aplikacja i serwer analizy w centrum danych OVH we Francji; treść zgłoszenia trafia do zaufanego dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych",
  },
  {
    emoji: "\ud83d\uddd1\ufe0f",
    title: "Prawo do usunięcia",
    desc: "Kopię danych pobierzesz, a konto usuniesz w panelu albo na żądanie. Art. 17 RODO",
  },
  {
    emoji: "\ud83d\udeab",
    title: "Bez reklam i sprzedaży danych",
    desc: "Danych nie sprzedajemy; dostęp mają tylko dostawcy niezbędni do usługi, opisani w Polityce prywatności",
  },
  {
    emoji: "\ud83d\udd27",
    title: "Ograniczone przechowywanie",
    desc: "Dane przechowujemy tak długo, jak wymaga tego umowa, rozliczenia i obrona roszczeń; okresy opisuje Polityka prywatności",
  },
  {
    emoji: "\ud83d\udcdc",
    title: "Transparentna polityka",
    desc: "Pełna dokumentacja przetwarzania. Bez ukrytych klauzul",
  },
];
