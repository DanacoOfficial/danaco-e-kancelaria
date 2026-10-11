import type { FAQItem } from "@/types";
import { opisMetodPlatnosci } from "@/data/metody-platnosci";
import { ADDONS, BASE_PLANS, NAJTANSZY_PAKIET, ROZBUDOWA_ANALIZY } from "@/data/plans";
import { CZAS_ANALIZY, OPIS_CZASU_ANALIZY } from "@/data/czas-realizacji";

const NAJDROZSZY_PAKIET = BASE_PLANS.reduce((max, p) => (p.price > max.price ? p : max));

export const faqItems: FAQItem[] = [
  {
    q: "Czy to jest kancelaria adwokacka?",
    a: "Nie. e-kancelaria.app to platforma pomocy prawnej online, która wykorzystuje zaawansowany system analizy prawnej. Nie jest kancelarią adwokacką ani radcowską. Dostarczamy analizę prawną, strategię działania i gotowe pisma procesowe oparte na aktualnych przepisach i orzecznictwie.",
  },
  {
    q: "Co jeśli analiza mnie nie zadowoli? Czy mogę odzyskać pieniądze?",
    a: "Tak. Jeśli analiza zawiera błąd merytoryczny — wskazuje przepisy nieadekwatne do sprawy, pomija kluczowe aspekty lub zawiera błędne podstawy prawne — przysługuje Ci pełny zwrot. Zgłoszenia reklamacyjne rozpatrujemy w ciągu 14 dni. Napisz na support@e-kancelaria.app z numerem sprawy i opisem błędu.",
  },
  {
    q: `Co jeśli analiza nie przyjdzie w ${CZAS_ANALIZY.minuty} minut?`,
    a: `${CZAS_ANALIZY.opoznienie} Możesz też napisać na support@e-kancelaria.app z numerem sprawy — odpowiemy niezwłocznie.`,
  },
  {
    q: "Jak szybko dostanę analizę?",
    a: `${OPIS_CZASU_ANALIZY} Wynik trafia na stronę wyniku i na podany adres e-mail, więc po płatności możesz zamknąć stronę.`,
  },
  {
    q: "Czy mogę użyć analizy w sądzie?",
    a: "Analiza zawiera podstawy prawne, orzecznictwo i gotowe pisma procesowe z sygnaturami orzeczeń. Możesz wykorzystać je jako materiał pomocniczy przy sporządzaniu pism lub jako punkt wyjścia do konsultacji z adwokatem.",
  },
  {
    q: "Co jeśli moja sprawa jest skomplikowana?",
    a: "System analizuje każdą sprawę indywidualnie, niezależnie od stopnia skomplikowania. Jeśli wykryje, że sprawa wymaga osobistej konsultacji z prawnikiem, poinformuje Cię o tym w analizie.",
  },
  {
    q: "Czy moje dane są bezpieczne?",
    a: "Dane są chronione technicznie: szyfrowanie w transmisji (TLS) oraz w spoczynku w usługach Cloudflare (AES-256). Aplikacja i serwer analizy działają na serwerach OVH we Francji (UE). Treść zgłoszenia jest przekazywana do modelu językowego Claude (Anthropic, USA) — szczegóły znajdziesz w Polityce prywatności. Usunięcie danych możliwe jest na Twoje żądanie.",
  },
  {
    q: "Jakie formy płatności akceptujecie?",
    a: `${opisMetodPlatnosci(true)}. Płatności obsługiwane przez certyfikowanego operatora Stripe.`,
  },
  {
    q: "Czy mogę wgrać kilka dokumentów naraz?",
    a: `Tak. Cena zależy od pakietu, nie od liczby plików: pakiety kosztują od ${NAJTANSZY_PAKIET.price} zł netto do ${NAJDROZSZY_PAKIET.price} zł netto, a każdy ma limit materiału — od ${NAJTANSZY_PAKIET.docLimit.pages} stron i ${NAJTANSZY_PAKIET.docLimit.mb} MB do ${NAJDROZSZY_PAKIET.docLimit.pages} stron i ${NAJDROZSZY_PAKIET.docLimit.mb} MB. Dodatki ${ADDONS.map((a) => `${a.name} (+${a.price} zł netto)`).join(" i ")} dobierasz w koszyku, a kolejny dokument do zakończonej sprawy dodasz Rozbudową analizy za ${ROZBUDOWA_ANALIZY.price} zł netto.`,
  },
  {
    q: "Czy wynik można pobrać jako PDF?",
    a: "Tak. Analiza, strategia i gotowe pisma dostępne do pobrania w formacie PDF. Link do pobrania otrzymasz także na podany adres email.",
  },
];
