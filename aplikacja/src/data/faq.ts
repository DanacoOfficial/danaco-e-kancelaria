import type { FAQItem } from "@/types";
import { opisMetodPlatnosci } from "@/data/metody-platnosci";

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
    q: "Co jeśli analiza nie przyjdzie w 15 minut?",
    a: "Standardowo analiza jest gotowa w ciągu 5-15 minut. Przy szczególnie dużym obciążeniu może potrwać do 30 minut. Jeśli po 30 minutach nadal nie masz wyniku, skontaktuj się z nami na support@e-kancelaria.app — odpowiemy niezwłocznie i w razie problemu zwrócimy opłatę.",
  },
  {
    q: "Jak szybko dostanę analizę?",
    a: "Standardowo w ciągu kilku minut od wgrania dokumentu i dokonania płatności. System automatycznie analizuje Twoją sprawę, sprawdza przepisy i orzecznictwo, a następnie generuje kompletną analizę z rekomendacjami.",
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
    a: "Tak. Każdy dokument do 8 stron to 149 zł. Kolejne dokumenty w tym samym zgłoszeniu z rabatem 50%. Możesz wgrać do 10 plików jednocześnie.",
  },
  {
    q: "Czy wynik można pobrać jako PDF?",
    a: "Tak. Analiza, strategia i gotowe pisma dostępne do pobrania w formacie PDF. Link do pobrania otrzymasz także na podany adres email.",
  },
];
