import type { Headline } from "@/types";
import { KROTKO_CZAS_ANALIZY } from "@/data/czas-realizacji";

export const headlines: Headline[] = [
  {
    main: "Masz pismo z sądu?",
    accent: "Przygotujemy odpowiedź.",
    desc: `Pełna analiza prawna, strategia działania i gotowe pismo — ${KROTKO_CZAS_ANALIZY}, bez wychodzenia z domu.`,
  },
  {
    main: "Problem z windykacją?",
    accent: "Sprawdzimy Twoje prawa.",
    desc: `Czy roszczenie jest zasadne, czy przedawnione — odpowiedź dostaniesz ${KROTKO_CZAS_ANALIZY}, z konkretnymi podstawami prawnymi.`,
  },
  {
    main: "Umowa budzi wątpliwości?",
    accent: "Sprawdzimy każdy zapis.",
    desc: "Klauzule abuzywne, ukryte koszty, niekorzystne warunki — wskażemy ryzyka i zaproponujemy rozwiązanie.",
  },
  {
    main: "Sprawa spadkowa?",
    accent: "Wyjaśnimy co robić dalej.",
    desc: "Przyjęcie, odrzucenie spadku, zachowek, długi spadkowe — kompleksowa analiza Twojej sytuacji prawnej.",
  },
  {
    main: "Nie wiesz jakie masz prawa?",
    accent: "Pokażemy Ci je.",
    desc: "Opisz swoją sytuację własnymi słowami. Nasz system znajdzie przepisy, orzecznictwo i konkretne rozwiązanie.",
  },
];
