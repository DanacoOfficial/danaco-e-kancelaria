// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

/**
 * ChatWidget — logika + struktura
 * Cały wygląd (kolory, animacje, spacing) → ChatWidget.module.css
 *
 * Panel boczny z dwoma zakładkami:
 *   • Asystent — model przez /api/asystent → Claude Code CLI (8792).
 *     Lista getResponse to tylko zapas, gdy model nie odpowie.
 *   • Twoja sprawa —konfiguracja pakietu, add-onów i dokumentów
 */

import { useState, useRef, useEffect, useEffectEvent, useCallback, memo } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  MessageCircle, X, Send, Scale,
  Check, Zap, Sparkles, User,
  FileText, Trash2, Plus, FolderOpen,
} from "lucide-react";
import styles from "./ChatWidget.module.css";
import { useCaseContext } from "@/context/CaseContext";
import { BASE_PLANS, ADDONS, planPoId } from "@/data/plans";
import { trackFunnel } from "@/lib/analytics";
import { czyNachodzi, prostokatyChronionych } from "@/lib/omijanie-przyciskow";
import { opisMetodPlatnosci } from "@/data/metody-platnosci";
import { detectCase, DEADLINES, DOCUMENT_CHECKLISTS } from "@/utils/caseDetector";
import { adresKreatoraZKoszyka } from "@/components/case/koszyk-do-kreatora";
import { ROZSZERZENIA_PLIKOW_ZGLOSZENIA } from "@/components/form/pliki-zgloszenia";
import CenaNetto from "@/components/ui/CenaNetto";
import { kwotaZGroszami, rozbicieVat, STAWKA_VAT_PROC } from "@/lib/vat";

// ── Typy ─────────────────────────────────────────────────────────────
interface Message {
  role: "user" | "assistant";
  content: string;
  suggestions?: string[];
  /** Komunikat o niedostępności asystenta (bez treści merytorycznej). */
  blad?: boolean;
}
type Tab = "chat" | "case";

// Ceny w odpowiedziach asystenta pochodzą z katalogu pakietów (jedno źródło cen witryny i Workera).
const CENY = {
  basic: planPoId("basic").price,
  standard: planPoId("standard").price,
  pro: planPoId("pro").price,
  enterprise: planPoId("enterprise").price,
  pakiet: planPoId("pakiet-sprawy").price,
  konsultacja: planPoId("konsultacja-ekspercka").price,
};

const ADDON_ICON = { zap: Zap, sparkles: Sparkles, user: User } as const;
const PONOW = "Spróbuj ponownie";
const ADRES_POMOCY = "support@e-kancelaria.app";

// ── Powitanie zależne od strony ───────────────────────────────────────
function getPageGreeting(path: string): Message {
  const trust = "\n\n⚡ Analiza oparta na bazie 2,8 mln orzeczeń · wynik do 15 minut";
  if (path.startsWith("/cennik"))
    return { role: "assistant", content: "Cześć! 👋 Przeglądasz cennik? Pomogę dobrać pakiet do Twojej sprawy." + trust, suggestions: ["Ile kosztuje adwokat?", "Który pakiet do nakazu zapłaty?", "Mam sprawę pracowniczą"] };
  if (path.startsWith("/jak-to-dziala"))
    return { role: "assistant", content: "Cześć! 👋 3 kroki: opisujesz sprawę, płacisz, dostajesz analizę z pismem. Bez wizyty, bez czekania." + trust, suggestions: ["Który pakiet wybrać?", "Ile trwa analiza?", "Co dokładnie dostanę?"] };
  if (path.startsWith("/zgloszenie"))
    return { role: "assistant", content: "Cześć! 👋 Widzę, że wypełniasz zgłoszenie. Jeśli masz pytania — jestem tu. Mogę pomóc ocenić sprawę, dobrać pakiet i przeprowadzić Cię przez formularz." + trust, suggestions: ["Jakie dokumenty wgrać?", "Jak opisać sprawę?", "Ile to będzie kosztować?"] };
  if (path.startsWith("/dla-kancelarii"))
    return { role: "assistant", content: "Cześć! 👋 Interesujesz się ofertą dla kancelarii? Chętnie opowiem o integracji przez REST API i pakietach kredytów dla kancelarii.", suggestions: ["Jak działa integracja API?", "Ile kosztuje licencja B2B?", "Porozmawiaj z nami"] };
  return { role: "assistant", content: `Cześć! 👋 Masz sprawę prawną? Opisz mi w kilku słowach co się dzieje — powiem który pakiet będzie odpowiedni. Analiza od ${CENY.basic} zł netto, wynik do 15 minut.` + trust, suggestions: ["Który pakiet wybrać?", "Ile kosztuje analiza?", "Ile kosztuje adwokat?"] };
}

// ── Helpers ──────────────────────────────────────────────────────────
const MAX_MESSAGES = 50;

function normalizePolish(str: string): string {
  const map: Record<string, string> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  return str.replace(/[ąćęłńóśźż]/gi, (m) => map[m.toLowerCase()] || m);
}

// ── Odpowiedzi asystenta ───────────────────────────────────────────────
export function getResponse(input: string): { text: string; suggestions: string[] } {
  const raw = input.toLowerCase();
  const q = normalizePolish(raw); // normalized for matching
  // Helper: match against both raw and normalized
  const has = (pattern: string): boolean => raw.includes(pattern) || q.includes(normalizePolish(pattern));

  // ── Odpowiedzi kontekstowe formularza ──────────────────────────────

  // Kategoria / podtyp
  if (has("nie wiem któr") || has("która kategori") || has("którą wybrać"))
    return { text: "Nie martw się! Wybierz tę, która najbardziej pasuje do Twojej sytuacji. Jeśli np. masz pismo z sądu — wybierz \"Mam pismo z sądu\". Jeśli masz problem z umową — \"Sprawa z umową\". A jeśli naprawdę nic nie pasuje — \"Inne\" i opisz swoją sytuację.", suggestions: ["A jeśli pasuje do dwóch kategorii?", "Co to zmienia w analizie?"] };
  if (has("pasuje do dwóch") || has("dwie kategori"))
    return { text: "Wybierz tę kategorię, która opisuje Twój GŁÓWNY problem. Np. jeśli nakaz zapłaty dotyczy sprawy z umową — wybierz \"Pismo z sądu\" bo najważniejszy jest teraz termin na sprzeciw. W opisie sytuacji wspomnij o drugim aspekcie — analiza uwzględni oba.", suggestions: ["Ile mam czasu na reakcję?", "Co jeśli termin minął?"] };
  if (has("żadna nie pasuje") || has("zadna nie pasuje"))
    return { text: "Wybierz \"Inne — opiszę swoją sprawę\" na dole listy. W opisie wyjaśnij dokładnie co się stało — nasz system dopasuje analizę do Twojej sytuacji niezależnie od kategorii.", suggestions: ["Jak szczegółowo opisać?", "Ile to będzie kosztować?"] };
  if (has("wpływa na cenę") || has("wplywa na cene"))
    return { text: "Wybór kategorii nie wpływa na cenę — o cenie decyduje pakiet wybrany w kroku „Pakiet”. Kategoria wpływa tylko na to, jakie pytania zobaczysz i jak będzie przeprowadzona analiza.", suggestions: ["Ile kosztuje analiza?", "Który pakiet wybrać?"] };

  // Wywiad / pytania
  if (has("co mam napisać") || has("co napisać w opisie") || has("jak opisać") || has("szczegółowo opisać") || has("jak opisac"))
    return { text: "Opisz sytuację tak, jak opowiada się ją znajomemu prawnikowi. Najważniejsze:\n\n• Co się stało? (fakty)\n• Kiedy? (daty, terminy)\n• Kto jest drugą stroną?\n• Jakie masz dokumenty?\n• Czego oczekujesz?\n\nNie musisz znać terminów prawnych — opisz własnymi słowami.", suggestions: ["Czy muszę podać kwotę?", "A jeśli nie pamiętam dat?"] };
  if (has("pola są najważniejsze") || has("które pola"))
    return { text: "Pola z czerwoną gwiazdką * są wymagane — bez nich nie przejdziesz dalej. Ale im więcej wypełnisz, tym lepsza analiza. Szczególnie ważne jest pole \"Opisz sytuację\" — tam daj jak najwięcej szczegółów.", suggestions: ["Co jeśli nie znam odpowiedzi?", "Czy mogę wrócić i poprawić?"] };
  if (has("nie znam odpowiedzi") || has("nie wiem co wpisać") || has("nie pamiętam"))
    return { text: "Jeśli nie znasz dokładnej odpowiedzi — wybierz opcję \"Nie wiem\" lub \"Nie pamiętam\" (jeśli jest dostępna). W polu tekstowym napisz tyle ile wiesz — nawet przybliżone informacje są pomocne. Nie zmyślaj — lepiej napisać \"nie jestem pewien\" niż podać błędne dane.", suggestions: ["Czy mogę dosłać informacje później?", "A jeśli nie mam dokumentów?"] };
  if (has("zmienić odpowiedzi") || has("poprawić") || has("wrócić"))
    return { text: "Tak! Użyj przycisku „Wstecz”, aby wrócić do kroku „Dodatkowe informacje” i zmienić odpowiedzi. Na ekranie „Płatność” zobaczysz podsumowanie zamówienia.", suggestions: ["Dalej do następnego kroku"] };
  // Bezpieczeństwo płatności przed ogólnym „bezpiecz”, inaczej pytanie o płatność dostaje odpowiedź o danych.
  if (has("płatność") && has("bezpieczna"))
    return { text: "Tak — płatności obsługuje Stripe, certyfikowany system PCI DSS Level 1. Nie przechowujemy danych Twojej karty. BLIK jest obsługiwany bezpośrednio przez polskiego operatora.", suggestions: ["Jak szybko dostanę wynik?"] };
  if (has("dane są bezpieczne") || has("bezpiecz"))
    return { text: "Dbamy o bezpieczeństwo: połączenie jest szyfrowane (TLS 1.3), a dane w usługach Cloudflare — w spoczynku (AES-256). Aplikacja działa na serwerach w UE, a do analizy treść zgłoszenia trafia do zaufanego dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych — szczegóły w Polityce prywatności. Danych nie sprzedajemy. Możesz zażądać usunięcia danych w dowolnym momencie (RODO art. 17) albo usunąć konto w panelu.", suggestions: ["Kto ma dostęp do moich danych?", "Dalej do następnego kroku"] };

  // Dokumenty
  // Akcje nawigacyjne
  if (has("wypełnij formularz") || has("wypelnij formularz") || has("rozpocznij") || has("złóż sprawę") || has("zloz sprawe"))
    return { text: "Świetna decyzja! 🎯 Kliknij poniżej aby przejść do formularza — cały proces zajmie ~5 minut:\n\n1️⃣ Wybierz kategorię sprawy\n2️⃣ Odpowiedz na pytania\n3️⃣ Wgraj dokumenty\n4️⃣ Wybierz pakiet i zapłać\n\nWynik analizy otrzymasz do 15 minut od płatności.", suggestions: ["Jak złożyć sprawę?", "Ile to kosztuje?"] };

  // Savings calculator
  if (has("oszczędzę") || has("oszczędze") || has("vs adwokat") || has("ile zaoszczędze") || has("porównanie") || has("kosztuje adwokat"))
    return { text: `💰 Orientacyjne porównanie kosztów (stawki kancelarii różnią się zależnie od sprawy i miasta):\n\n🏛️ Tradycyjna obsługa prawna:\n• Konsultacja: ~200-400 zł\n• Pismo procesowe: ~800-1500 zł\n• Prowadzenie sprawy: ~2000-5000 zł\n\n⚡ e-kancelaria.app:\n• Analiza + pismo: ${CENY.pro} zł netto\n• Czas: do 15 minut\n\nPrzygotowujemy analizę i projekt pisma.`, suggestions: ["Który pakiet wybrać?", "Wypełnij formularz"] };

  // Dokumenty — SPECYFICZNE pytania PRZED ogólnym matcherem "dokument"
  if (has("nie mam dokumentów") || has("bez dokumentów") || has("nie mam dokument"))
    return { text: "Możesz przejść dalej bez dokumentów — krok uploadu jest opcjonalny. Analiza będzie oparta na Twoich odpowiedziach. Dokumenty znalezione później dodasz w „Rozbudowie analizy” — odsyłacz jest w wiadomości z wynikiem.", suggestions: ["Dalej bez dokumentów", "Jak szybko dostanę wynik?"] };
  if (has("dosłać później") || has("dosłać póżniej") || has("dosylac") || has("mogę dosłać"))
    return { text: "Dokumenty wgrywasz w kroku z plikami, przed płatnością — analiza rusza zaraz po opłaceniu i opiera się na tym, co już jest w sprawie. Dokument znaleziony później dodasz w „Rozbudowie analizy”; odsyłacz jest w wiadomości z wynikiem.", suggestions: ["Dalej do następnego kroku"] };
  if (has("format") || has("jaki plik"))
    return { text: "Akceptujemy: PDF, JPG, JPEG, PNG, DOC, DOCX. Maksymalny rozmiar jednego pliku to 20 MB. Liczba plików nie jest ograniczona.", suggestions: ["Jak szybko dostanę wynik?"] };
  if (has("jakie dokumenty") || has("dokument") || has("plik") || has("wgra"))
    return { text: "Wgraj dokumenty związane ze sprawą:\n\n• Pismo z sądu, nakaz zapłaty, pozew\n• Umowę, aneks, wypowiedzenie\n• Korespondencję (maile, SMS-y, listy)\n• Wezwanie do zapłaty, faktury\n• Zdjęcia dokumentów\n\nFormat: PDF, JPG, PNG, DOC, DOCX, TXT. Max 20 MB na plik.", suggestions: ["A jeśli nie mam dokumentów?", "Czy mogę dosłać później?"] };

  // Email / podsumowanie
  if (has("gdzie zobaczę wynik") || has("gdzie wynik"))
    return { text: "Wynik analizy pojawi się na ekranie po zakończeniu analizy (do 15 minut od płatności). Dodatkowo wyślemy go na Twój e-mail w formacie PDF. Zachowaj link do strony wyników — możesz wrócić do analizy w dowolnym momencie.", suggestions: ["Jak szybko dostanę wynik?", "Czy mogę wydrukować wynik?"] };

  // Pakiety — SPECYFICZNE przed OGÓLNYMI
  if (has("pakiet sprawy") || has("co zawiera pakiet"))
    return { text: `Kompleksowa pomoc (${CENY.pakiet} zł netto) to kompletna obsługa:\n\n✓ Pełna analiza prawna\n✓ Strategia A/B/C\n✓ Gotowe pismo procesowe PDF\n✓ Orzecznictwo SN i SA z sygnaturami\n✓ Mapa sprawy — 21 sekcji\n✓ Wynik do 15 minut\n\nNajlepsza opcja jeśli sprawa jest poważna i zależy Ci na kompletności.`, suggestions: ["Czy mogę zmienić pakiet później?", "Zapłać i uzyskaj analizę"] };
  if (has("zmienić pakiet") || has("zmienic pakiet"))
    return { text: "Tak — przed płatnością możesz zmienić pakiet w dowolnym momencie. Wróć do kroku „Pakiet” i wybierz inny. Po płatności zmiana nie jest możliwa.", suggestions: ["Który pakiet wybrać?"] };
  if (has("który pakiet") || has("jaki pakiet") || (has("pakiet") && has("wybr")))
    return { text: `Zależy od Twojej sprawy:\n\n• **Sprawdź sytuację (${CENY.basic} zł netto)** — chcesz wiedzieć na czym stoisz\n• **Analiza + Strategia (${CENY.standard} zł netto)** — chcesz wiedzieć CO robić\n• **Gotowe pismo (${CENY.pro} zł netto)** — potrzebujesz gotowego pisma do sądu\n• **Kompleksowa pomoc (${CENY.pakiet} zł netto)** — pełna obsługa: analiza, strategia, pismo, orzecznictwo\n\nKwotę VAT i cenę brutto zobaczysz w koszyku.\n\nJeśli nie wiesz — opisz sprawę, a podpowiem.`, suggestions: ["Mam nakaz zapłaty", "Sprawa pracownicza", "Umowa do sprawdzenia"] };

  // Cena / koszt
  if (has("nakaz zapłaty") || has("nakaz zaplaty"))
    return { text: `Do sprzeciwu od nakazu zapłaty polecam pakiet **Gotowe pismo (${CENY.pro} zł netto)** — zawiera gotowe pismo procesowe z petitum i uzasadnieniem, gotowe do złożenia w sądzie. Pamiętaj: masz 14 dni od doręczenia nakazu na złożenie sprzeciwu!`, suggestions: ["Wybierz Gotowe pismo w Twojej sprawie", "Ile mam czasu na sprzeciw?"] };
  if (has("pracownic") || has("zwolni") || has("wypowiedz"))
    return { text: `Sprawy pracownicze — **Analiza + Strategia (${CENY.standard} zł netto)** jako minimum. Jeśli chcesz gotowe odwołanie do sądu pracy, weź **Gotowe pismo (${CENY.pro} zł netto)**. Pamiętaj: na odwołanie od wypowiedzenia masz 21 dni!`, suggestions: ["Wybierz Analiza + Strategia w Twojej sprawie", "Wybierz Gotowe pismo w Twojej sprawie"] };
  if (has("umow") || has("kontrakt") || has("najem"))
    return { text: `Do analizy umowy przed podpisaniem wystarczy **Sprawdź sytuację (${CENY.basic} zł netto)**. Jeśli chcesz strategię negocjacyjną i projekt zmian — **Analiza + Strategia (${CENY.standard} zł netto)**.`, suggestions: ["Wybierz Sprawdź sytuację w Twojej sprawie", "Wybierz Analiza + Strategia w Twojej sprawie"] };
  // „ile” jako całe słowo: dopasowanie podciągu łapało „ile dni na sprzeciw” i podsuwało cennik.
  const ileSlowo = /(^|[^\p{L}])ile([^\p{L}]|$)/u.test(raw);
  if ((has("cen") || has("kosztu") || ileSlowo) && has("kosztuje"))
    return { text: `Ceny pakietów (netto):\n\n• Sprawdź sytuację: ${CENY.basic} zł netto\n• Analiza + Strategia: ${CENY.standard} zł netto\n• Gotowe pismo: ${CENY.pro} zł netto\n• Analiza + Orzecznictwo: ${CENY.enterprise} zł netto\n• Kompleksowa pomoc: ${CENY.pakiet} zł netto\n• Konsultacja ekspercka: ${CENY.konsultacja} zł netto\n\nJedna opłata, bez dopłat i abonamentu. VAT 23% i cenę brutto zobaczysz w koszyku przed płatnością — bez ukrytych kosztów.`, suggestions: ["Który pakiet wybrać?", "Otwórz Twoją sprawę"] };
  if (ileSlowo && (has("kosztow") || has("płac") || has("plac") || has("zapłac") || has("zaplac") || has("cena") || has("pakiet")))
    return { text: `Pakiety od ${CENY.basic} zł netto (Sprawdź sytuację) do ${CENY.pakiet} zł netto (Kompleksowa pomoc). VAT i cenę brutto zobaczysz w koszyku, w kroku Zamówienie. Kliknij "Porównaj pakiety" żeby zobaczyć co zawiera każdy.`, suggestions: ["Który pakiet wybrać?", "Otwórz Twoją sprawę"] };

  // Płatność — SPECYFICZNE przed OGÓLNYMI
  if (has("płat") || has("blik") || has("kart") || has("przelew"))
    return { text: `Akceptujemy: ${opisMetodPlatnosci()}. Płatność jednorazowa — bez abonamentu, bez ukrytych kosztów.`, suggestions: ["Czy płatność jest bezpieczna?", "Jak szybko dostanę wynik?"] };

  // Czas / szybkość
  // Pytania o terminy procesowe przed ogólnymi „czas” i „termin”: inaczej trafiały w odpowiedź o czasie analizy.
  if (has("termin minął") || has("po terminie"))
    return { text: "Nawet jeśli termin minął — nie rezygnuj. Istnieją instrumenty prawne: wniosek o przywrócenie terminu (jeśli uchybienie było niezawinione), sprzeciw od wyroku zaocznego, czy skarga o wznowienie. Opisz swoją sytuację — przeanalizujemy opcje.", suggestions: ["Wypełnij formularz", "Jaki to koszt?"] };
  if (has("termin biegnie") || has("od doręczenia") || has("od kiedy liczyć"))
    return { text: "Tak — terminy procesowe biegną od dnia doręczenia pisma. Przy odbiorze osobistym — od tego dnia. Jeśli było awizo — liczy się data odbioru z poczty (lub upływ 14-dniowego terminu awizowania). Jeśli e-Sąd — od momentu zalogowania do systemu.", suggestions: ["Co jeśli termin minął?", "Ile mam czasu na sprzeciw?"] };
  if (has("ile mam czasu") || has("czas na reakcję") || has("czas na sprzeciw"))
    return { text: "Kluczowe terminy:\n\n• Sprzeciw od nakazu zapłaty: **14 dni**\n• Odpowiedź na pozew: **14 dni**\n• Zażalenie: **7 dni**\n• Apelacja: **14 dni** od uzasadnienia\n• Odwołanie od wypowiedzenia: **21 dni**\n\nTermin biegnie od dnia doręczenia pisma.", suggestions: ["Co jeśli termin minął?", "Czy termin biegnie od doręczenia?"] };
  if (has("czas") || has("szybk") || has("minut") || has("kiedy") || has("jak szybko"))
    return { text: "Wynik analizy otrzymasz do 15 minut od płatności — przy prostszych sprawach szybciej. Zobaczysz go na ekranie, a PDF przyjdzie na e-mail.", suggestions: ["Co zawiera analiza?", "Ile to kosztuje?"] };

  // Termin / sprzeciw
  if (has("termin") || has("sprzeciw") || has("ile mam czasu"))
    return { text: "⏰ UWAGA — terminy procesowe są bezwzględne!\n\n🔴 Sprzeciw od nakazu zapłaty: 14 dni\n🔴 Odpowiedź na pozew: 14 dni\n🟡 Zażalenie: 7 dni\n🟡 Apelacja: 14 dni od uzasadnienia\n🟡 Odwołanie od wypowiedzenia: 21 dni\n\nPo upływie terminu tracisz prawo do reakcji! Nasza analiza wskaże dokładny termin i przygotuje pismo do 15 minut od płatności.", suggestions: ["Wypełnij formularz teraz", "Co jeśli termin minął?", "Czy termin biegnie od doręczenia?"] };

  // Kontakt
  if (has("kontakt") || has("mail") || has("telefon"))
    return { text: "Napisz do nas: support@e-kancelaria.app — odpowiadamy w kilka godzin. W nagłych sprawach opisz pilność w temacie maila.", suggestions: ["Jak to działa?", "Ile kosztuje analiza?"] };

  // Ogólne
  if (has("jak") && (has("działa") || has("działać")))
    return { text: "3 proste kroki:\n\n1️⃣ Opisujesz sprawę i wgrywasz dokumenty\n2️⃣ Wybierasz pakiet i płacisz online\n3️⃣ Otrzymujesz analizę z gotowym pismem — do 15 min\n\nBez rejestracji, bez wizyty w kancelarii.", suggestions: ["Ile to kosztuje?", "Jakie dokumenty mogę wgrać?", "Czy dane są bezpieczne?"] };
  if (has("spraw") || has("rodzaj") || has("obsług"))
    return { text: "Obsługujemy m.in.:\n\n• Nakazy zapłaty, sprzeciwy, pozwy\n• Windykację i egzekucję komorniczą\n• Rozwody, alimenty, podział majątku\n• Prawo pracy (zwolnienia, mobbing)\n• Sprawy karne (zarzuty, areszt)\n• Umowy (analiza, spory)\n• Firmy (rejestracja, umowy handlowe)", suggestions: ["Ile to kosztuje?", "Jak to działa?", "Który pakiet wybrać?"] };

  // Brakujące kontekstowe matchery
  if (has("ile to będzie kosztować") || has("ile to kosztuje") || has("jaki to koszt"))
    return { text: `Cena zależy od wybranego pakietu — od ${CENY.basic} zł netto do ${CENY.pakiet} zł netto. VAT i cenę brutto zobaczysz w koszyku, w kroku Zamówienie, zanim zapłacisz. Bez ukrytych kosztów.`, suggestions: ["Który pakiet wybrać?", "Co zawiera Kompleksowa pomoc?"] };
  if (has("muszę podać kwotę") || has("czy kwota"))
    return { text: "Podanie kwoty nie jest obowiązkowe, ale bardzo pomaga w analizie — pozwala nam ocenić proporcjonalność roszczeń i dobrać odpowiednią strategię. Wpisz orientacyjną kwotę jeśli ją znasz.", suggestions: ["Co jeśli nie znam kwoty?", "Dalej do następnego kroku"] };
  if (has("kto ma dostęp") || has("dostęp do danych") || has("dostęp do moich"))
    return { text: "Zgłoszenie przetwarza system analizy platformy. Dostęp administracyjny ma wyłącznie upoważniony personel Operatora, w zakresie niezbędnym do działania usługi i bezpieczeństwa; danych nie sprzedajemy. Szczegóły opisuje Polityka prywatności.", suggestions: ["Czy mogę usunąć dane?", "Dalej do następnego kroku"] };
  if (has("co to zmienia") || has("zmienia w analizie"))
    return { text: "Wybór kategorii wpływa na to, jakie pytania zobaczysz w wywiadzie i jak będzie przeprowadzona analiza. System dostosowuje głębokość i kierunek analizy do rodzaju sprawy. Cena zależy od pakietu, nie od kategorii.", suggestions: ["Który pakiet wybrać?"] };
  if (has("dalej") && (has("krok") || has("dokumentów") || has("bez")))
    return { text: "Możesz przejść dalej — kliknij przycisk \"Dalej\" na dole formularza. Jeśli widzisz, że przycisk nie działa — sprawdź, czy wymagane pola są wypełnione (oznaczone *).", suggestions: ["Które pola są wymagane?"] };
  if (has("wydrukować") || has("drukować"))
    return { text: "Tak — strona wyników jest przystosowana do druku. Użyj Ctrl+P (lub Cmd+P na Mac). Pismo procesowe możesz pobrać jako plik i wydrukować osobno.", suggestions: ["Jak szybko dostanę wynik?"] };
  if (has("usunąć dane") || has("usunac dane"))
    return { text: "Tak. Konto wraz z zapisanymi danymi usuniesz samodzielnie w panelu konta — usunięcie następuje niezwłocznie. Możesz też napisać na support@e-kancelaria.app z prośbą o usunięcie danych (art. 17 RODO).", suggestions: [] };
  if (has("nie znam kwoty") || has("nie wiem ile"))
    return { text: "Nic się nie stało — wpisz \"nie znam kwoty\" lub pomiń to pole jeśli jest opcjonalne. Analiza uwzględni pozostałe informacje.", suggestions: ["Dalej do następnego kroku"] };

  // Smart Case Detection — jeśli żaden pattern nie zadziałał, spróbuj wykryć sprawę z opisu
  if (input.length > 15) {
    const detected = detectCase(input);
    if (detected && detected.confidence > 30) {
      const deadlines = detected.subtypeId ? DEADLINES[detected.subtypeId] : undefined;
      const checklist = detected.subtypeId ? DOCUMENT_CHECKLISTS[detected.subtypeId] : undefined;

      let response = `🔍 Na podstawie Twojego opisu wygląda na sprawę: **${detected.categoryLabel}`;
      if (detected.subtypeLabel) response += ` → ${detected.subtypeLabel}`;
      response += `** (pewność: ${detected.confidence}%)`;

      if (deadlines?.length) {
        response += "\n\n⏰ Kluczowe terminy:";
        for (const d of deadlines) {
          response += `\n${d.urgent ? "🔴" : "🟡"} ${d.action}: ${d.okres}`;
        }
      }

      if (checklist?.length) {
        response += "\n\n📋 Dokumenty do przygotowania:";
        for (const c of checklist.filter(c => c.required)) {
          response += `\n• ${c.doc}`;
        }
      }

      response += "\n\nChcesz rozpocząć analizę tej sprawy?";

      return { text: response, suggestions: ["Wypełnij formularz", "Który pakiet wybrać?", "Ile to kosztuje?"] };
    }
  }

  return { text: "Chętnie pomogę! Zadaj pytanie dotyczące formularza, Twojej sprawy, pakietów lub sposobu działania platformy. Możesz też opisać swoją sytuację — podpowiem co dalej.", suggestions: ["Jak opisać sprawę?", "Ile kosztuje analiza?", "Który pakiet wybrać?", "Jakie sprawy obsługujecie?"] };
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(2)} MB`;
}

// Odpowiedzi używają **pogrubień** — zamiana na <strong> bez wstrzykiwania HTML.
function sformatuj(tekst: string) {
  return tekst.split(/(\*\*[^*\n]+\*\*)/g).map((cz, i) =>
    cz.startsWith("**") && cz.endsWith("**") && cz.length > 4 ? <strong key={i}>{cz.slice(2, -2)}</strong> : cz,
  );
}

// ── Memoized message bubble (prevents re-render of all messages) ──
const MessageBubble = memo(function MessageBubble({ msg }: { msg: Message }) {
  return (
    <div className={msg.role === "user" ? styles.msgRowUser : styles.msgRowBot} style={{ display: "flex" }}>
      {msg.role === "assistant" && (
        <div className={styles.botAvatarMini}><Scale size={12} /></div>
      )}
      <div
        className={`${styles.bubble} ${msg.role === "user" ? styles.bubbleUser : styles.bubbleBot}`}
        role={msg.blad ? "alert" : "article"}
        aria-label={msg.role === "user" ? "Twoja wiadomość" : msg.blad ? "Asystent niedostępny" : "Odpowiedź Pana Paragrafa"}
      >
        {msg.role === "assistant" ? sformatuj(msg.content) : msg.content}
      </div>
    </div>
  );
});

/** Wskazówka czatu dla kroku kreatora (`wizard:step-change`, kroki 0–2: Sprawa, Szczegóły, Pakiet). */
export function wskazowkaKrokuKreatora(krok: unknown): { text: string; suggestions: string[] } | undefined {
  const wskazowki: Record<number, { text: string; suggestions: string[] }> = {
    0: { text: "💡 W kroku „Sprawa” wybierz kategorię. Jeśli żadna nie pasuje, kliknij „Dalej” — przyjmiemy „Inne” i przeanalizujemy sprawę na podstawie opisu i dokumentów.", suggestions: ["Nie wiem którą wybrać", "Co mam napisać w opisie?", "Czy to wpływa na cenę?"] },
    1: { text: "📝 W kroku „Dodatkowe informacje” pytania, opis i dokumenty są zalecane, nie obowiązkowe: pomagają w analizie, ale możesz je pominąć jednym przyciskiem.", suggestions: ["Jakie dokumenty wgrać?", "Czy mogę dosłać później?", "Gdzie zobaczę wynik?"] },
    2: { text: "🛒 W kroku „Płatność” pakiet jest już zaznaczony (możesz go zmienić). Podaj e-mail, zaznacz akceptację Regulaminu, OWU i oba oświadczenia, a potem zapłać.", suggestions: ["Ile kosztuje adwokat?", "Co zawiera Kompleksowa pomoc?", "Czy mogę zmienić pakiet później?"] },
  };
  return typeof krok === "number" ? wskazowki[krok] : undefined;
}

// ════════════════════════════════════════════════════════════════════
export default function ChatWidget() {
  const pathname = usePathname();
  const router = useRouter();

  const {
    plan, selectedAddons, files, totalZl, itemCount,
    setPlan, toggleAddon, addFiles, removeFile,
  } = useCaseContext();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("chat");
  const [hasNotification, setHasNotification] = useState(false);
  const [showPeek, setShowPeek] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => [getPageGreeting(pathname)]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const bubbleBtnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Efekty ───────────────────────────────────────────────────────
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);
  useEffect(() => { if (isOpen && activeTab === "chat") setTimeout(() => inputRef.current?.focus(), 100); }, [isOpen, activeTab]);
  // Nowa strona = nowe powitanie; stan korygowany w renderze, bez efektu.
  const [greetedPath, setGreetedPath] = useState(pathname);
  if (pathname !== greetedPath) {
    setGreetedPath(pathname);
    setMessages([getPageGreeting(pathname)]);
    setActiveTab("chat");
  }

  // Auto-zaczepka — pokazuje dymek „Masz pytania? Chętnie pomogę” na KAŻDEJ stronie
  // po 4s. Dymek chowa się automatycznie po 10s (nie blokuje ponownego pokazania).
  // Tylko RĘCZNE zamknięcie (X) dezaktywuje dymek do końca sesji (chat_peek_dismissed).
  useEffect(() => {
    try {
      if (sessionStorage.getItem("chat_peek_dismissed")) return;
    } catch { /* bez sessionStorage dymek pokazuje się jak przy pierwszej wizycie */ }
    if (isOpen) return; // nie pokazuj jeśli panel już otwarty
    const t = setTimeout(() => {
      setShowPeek(true);
      setHasNotification(true);
    }, 4000);
    return () => clearTimeout(t);
  }, [pathname, isOpen]);

  // Auto-ukrycie dymka po 10s od pojawienia się — NIE zapisuje w sessionStorage,
  // więc przy zmianie strony / odświeżeniu dymek pokaże się ponownie.
  useEffect(() => {
    if (!showPeek) return;
    const t = setTimeout(() => setShowPeek(false), 10000);
    return () => clearTimeout(t);
  }, [showPeek]);

  // Bąbelek ustępuje, gdy nachodzi na przycisk lub pole w obszarze [data-czat-omija] (kreator, kasa).
  const bubbleWrapRef = useRef<HTMLDivElement>(null);
  const [ustepuje, setUstepuje] = useState(false);
  useEffect(() => {
    let ramka = 0;
    const sprawdz = () => {
      ramka = 0;
      const obszary = [...(bubbleWrapRef.current?.children ?? [])].map((el) => el.getBoundingClientRect());
      // Otwarte okno (np. zamówienie produktu w portalu) ma pierwszeństwo: dymek chowa się w całości.
      setUstepuje(!!document.querySelector("[data-czat-ukryj]") || czyNachodzi(obszary, prostokatyChronionych()));
    };
    const zaplanuj = () => { if (!ramka) ramka = requestAnimationFrame(sprawdz); };
    zaplanuj();
    window.addEventListener("scroll", zaplanuj, { passive: true });
    window.addEventListener("resize", zaplanuj);
    const obserwator = new MutationObserver(zaplanuj);
    obserwator.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(ramka);
      window.removeEventListener("scroll", zaplanuj);
      window.removeEventListener("resize", zaplanuj);
      obserwator.disconnect();
    };
  }, [pathname, showPeek]);

  // ── Logika chatu ─────────────────────────────────────────────────
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesRef = useRef<Message[]>([]);
  const ostatniePytanieRef = useRef<string>("");
  const pathnameRef = useRef<string>("");
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { pathnameRef.current = pathname; }, [pathname]);

  const addMsg = useCallback((msg: Message) => {
    setMessages(prev => {
      const updated = [...prev, msg];
      return updated.length > MAX_MESSAGES ? updated.slice(-MAX_MESSAGES) : updated;
    });
  }, []);

  const sendMessage = useCallback((wejscie: string) => {
    const text = wejscie === PONOW && ostatniePytanieRef.current ? ostatniePytanieRef.current : wejscie;
    trackFunnel("asystent_zapytany", { dlugosc: text.length });
    addMsg({ role: "user", content: text });
    setInput("");
    setIsTyping(true);
    // Safety timeout — typing indicator max 3s
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);

    // Obsługa skrótów "Wybierz X w Twojej sprawie"
    if (text.startsWith("Wybierz ") && text.includes("w Twojej sprawie")) {
      const planNameRaw = text.replace("Wybierz ", "").replace(" w Twojej sprawie", "").trim().toLowerCase();
      const found = BASE_PLANS.find(p => p.name.toLowerCase().includes(planNameRaw));
      if (found) {
        setPlan(found.id);
        setTimeout(() => {
          setActiveTab("case");
          setIsTyping(false);
          addMsg({
            role: "assistant",
            content: `Gotowe! Pakiet "${found.name}" (${found.price} zł netto) jest wybrany w Twojej sprawie. Zakładka przełączona — możesz teraz dodać opcje rozszerzające i dokumenty.`,
            suggestions: ["Jak złożyć sprawę?", "Ile trwa analiza?"],
          });
        }, 600);
        return;
      }
    }

    if (text === "Otwórz Twoją sprawę") {
      setTimeout(() => {
        setActiveTab("case"); setIsTyping(false);
        addMsg({ role: "assistant", content: "Otwieram zakładkę „Twoja sprawa”. Wybierz pakiet i dodaj dokumenty.", suggestions: [] });
      }, 400);
      return;
    }

    // Model odpowiada w kilka sekund, więc wskaźnik pisania trzyma się do
    // końca żądania — bez sztywnego okna, które gasło przed odpowiedzią.
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 60000);

    const historia = messagesRef.current.slice(-6).map((m) => ({
      rola: m.role === "user" ? "uzytkownik" : "asystent",
      tresc: m.content,
    }));

    (async () => {
      let tresc = "";
      let blad = "";
      try {
        const res = await fetch("/api/asystent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pytanie: text, historia, strona: pathnameRef.current }),
          // Serwer kończy bieg CLI po 55 s; tu zapas na sieć.
          signal: AbortSignal.timeout(60_000),
        });
        const dane = (await res.json().catch(() => ({}))) as { ok?: boolean; odpowiedz?: string; error?: string };
        if (res.status === 429 && dane.error) tresc = dane.error;
        else if (dane.ok && dane.odpowiedz) tresc = dane.odpowiedz;
        else if ((res.status === 503 || res.status === 504) && dane.error) blad = dane.error;
      } catch {
        tresc = "";
      }
      // Bez odpowiedzi modelu nie podstawiamy gotowej odpowiedzi z listy: na pytanie
      // o termin procesowy wracał wtedy cennik (UX-WYDAJNOSC-2). Komunikat jest jawny.
      if (tresc) {
        addMsg({ role: "assistant", content: tresc, suggestions: getResponse(text).suggestions });
      } else {
        ostatniePytanieRef.current = text;
        addMsg({
          role: "assistant",
          blad: true,
          content: `${blad || "Asystent jest chwilowo niedostępny i nie udzielił odpowiedzi."} Spróbuj ponownie za chwilę albo napisz: ${ADRES_POMOCY}.`,
          suggestions: [PONOW],
        });
      }
      setIsTyping(false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    })();
  }, [setPlan, addMsg]);

  // Zewnętrzne eventy — obsługa przez useEffectEvent widzi bieżący plan i stan.
  const onChatOpen = useEffectEvent((e: Event) => {
    const msg = (e as CustomEvent).detail?.message as string | undefined;
    setIsOpen(true); setHasNotification(false); setActiveTab("chat");
    if (msg) setTimeout(() => sendMessage(msg), 300);
  });
  const onCaseOpen = useEffectEvent(() => { setIsOpen(true); setActiveTab("case"); setHasNotification(false); });
  // Kreator nie otwiera panelu sam (decyzja właściciela z 09.10.2026): wskazówka czeka w czacie, bąbelek dostaje znacznik.
  const onWizardStep = useEffectEvent((e: Event) => {
    const hint = wskazowkaKrokuKreatora((e as CustomEvent).detail?.step);
    if (hint) {
      addMsg({ role: "assistant", content: hint.text, suggestions: hint.suggestions });
      setHasNotification(true);
    }
  });
  useEffect(() => {
    const chatHandler = (e: Event) => onChatOpen(e);
    const caseHandler = () => onCaseOpen();
    const wizardHandler = (e: Event) => onWizardStep(e);
    window.addEventListener("chat:open", chatHandler);
    window.addEventListener("case:open", caseHandler);
    window.addEventListener("wizard:step-change", wizardHandler);
    // Czat ładuje się z opóźnieniem (OdroczoneWidzety): sygnał, że zdarzenia z bufora można już podać.
    window.dispatchEvent(new Event("czat:gotowy"));
    return () => { window.removeEventListener("chat:open", chatHandler); window.removeEventListener("case:open", caseHandler); window.removeEventListener("wizard:step-change", wizardHandler); };
  }, []);

  const send = () => { const t = input.trim(); if (t) sendMessage(t); };

  const vat = rozbicieVat(totalZl * 100);

  const openPanel = () => { setIsOpen(true); setHasNotification(false); setShowPeek(false); };
  // Po zamknięciu fokus wraca na przycisk, który otwiera panel (WCAG 2.4.3).
  const closePanel = () => { setIsOpen(false); bubbleBtnRef.current?.focus(); };

  // Escape zamyka panel, a Tab krąży wyłącznie po jego elementach (panel ma aria-modal).
  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.stopPropagation(); closePanel(); return; }
    if (e.key !== "Tab") return;
    const elementy = panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([type="hidden"]):not([style*="display: none"]), [tabindex]:not([tabindex="-1"])',
    );
    if (!elementy || elementy.length === 0) return;
    const pierwszy = elementy[0];
    const ostatni = elementy[elementy.length - 1];
    if (e.shiftKey && document.activeElement === pierwszy) { e.preventDefault(); ostatni.focus(); }
    else if (!e.shiftKey && document.activeElement === ostatni) { e.preventDefault(); pierwszy.focus(); }
  };

  const handleGoToForm = () => { closePanel(); router.push(adresKreatoraZKoszyka()); };

  // ════════════════════════════════════════════════════════════════
  return (
    <>
      {/* ── Overlay ──────────────────────────────────────────────── */}
      <div
        className={styles.overlay}
        data-open={String(isOpen)}
        onClick={closePanel}
        aria-hidden="true"
      />

      {/* ── Panel boczny ─────────────────────────────────────────── */}
      <div
        ref={panelRef}
        className={styles.panel}
        data-open={String(isOpen)}
        onKeyDown={onPanelKeyDown}
        inert={!isOpen}
        aria-hidden={!isOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Pan Paragraf — asystent e-kancelaria.app"
      >
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLogo}>
            <span className={styles.logoMain}>e-kancelaria</span>
            <span className={styles.logoDot}>.app</span>
          </div>

          <div className={styles.headerStatus}>
            <span className={styles.statusDot} />
            <span className={styles.statusText}>Online — odpowiadam natychmiast</span>
          </div>

          <button className={styles.closeBtn} onClick={closePanel} aria-label="Zamknij">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className={styles.tabs}>
          <button
            type="button"
            className={styles.tab}
            data-active={String(activeTab === "chat")}
            aria-pressed={activeTab === "chat"}
            onClick={() => setActiveTab("chat")}
          >
            <MessageCircle size={14} />
            Pan Paragraf
          </button>
          <button
            type="button"
            className={styles.tab}
            data-active={String(activeTab === "case")}
            aria-pressed={activeTab === "case"}
            onClick={() => setActiveTab("case")}
          >
            <FolderOpen size={14} />
            Twoja sprawa
            {itemCount > 0 && (
              <span className={styles.tabBadge}>{itemCount > 9 ? "9+" : itemCount}</span>
            )}
          </button>
        </div>

        {/* ── TAB: ASYSTENT ──────────────────────────────────────── */}
        {activeTab === "chat" && (
          <>
            <div className={styles.chatBody} role="log" aria-live="polite" aria-relevant="additions" aria-label="Rozmowa z asystentem">
              {messages.map((msg, i) => (
                <div key={i}>
                  <MessageBubble msg={msg} />
                  {msg.role === "assistant" && msg.suggestions && i === messages.length - 1 && !isTyping && (
                    <div className={styles.suggestions}>
                      {msg.suggestions.map(s => (
                        <button key={s} className={styles.suggestionBtn} onClick={() => sendMessage(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div style={{ display: "flex" }} role="status" aria-label="Asystent przygotowuje odpowiedź">
                  <div className={`${styles.bubble} ${styles.bubbleBot}`}>
                    <div className={styles.typingDots}>
                      <span className={styles.dot} />
                      <span className={styles.dot} />
                      <span className={styles.dot} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className={styles.chatInputWrap}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && send()}
                placeholder="Zadaj pytanie..."
                className={styles.chatInput}
                aria-label="Pole do wpisywania pytań"
              />
              <button className={styles.sendBtn} onClick={send} disabled={!input.trim()} aria-label="Wyślij wiadomość">
                <Send size={16} />
              </button>
            </div>
            <div className={styles.trustFooter}>
              <span className={styles.trustItem}>🔒 Połączenie TLS 1.3</span>
              <span className={styles.trustItem}>🇪🇺 Aplikacja w UE</span>
              <span className={styles.trustItem}>✓ RODO</span>
            </div>
          </>
        )}

        {/* ── TAB: TWÓJ CASE ─────────────────────────────────────── */}
        {activeTab === "case" && (
          <>
            <div className={styles.caseBody}>

              {/* Pakiet bazowy */}
              <div>
                <p className={styles.sectionLabel}>Pakiet bazowy</p>
                <div className={styles.planList}>
                  {BASE_PLANS.map(p => {
                    const isSel = plan.id === p.id;
                    const isGold = p.color === "gold";
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={styles.planBtn}
                        data-selected={String(isSel)}
                        aria-pressed={isSel}
                        data-gold={String(isGold)}
                        onClick={() => setPlan(p.id)}
                      >
                        <div className={styles.planLeft}>
                          <div
                            className={styles.radio}
                            data-selected={String(isSel)}
                            data-gold={String(isGold)}
                            aria-hidden="true"
                          >
                            {isSel && <Check size={9} strokeWidth={3.5} />}
                          </div>
                          <div className={styles.planMeta}>
                            <span className={styles.planName}>
                              {p.name}
                              {p.badge && (
                                <span className={styles.planBadge} data-gold={String(isGold)}>
                                  {p.badge}
                                </span>
                              )}
                            </span>
                            <p className={styles.planTagline}>
                              {p.tagline}
                            </p>
                          </div>
                        </div>
                        <CenaNetto kwota={`${p.price} zł`} className={styles.planPrice} zlota={isGold} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opcje rozszerzające */}
              {plan.addonsAllowed.length > 0 && (
                <div>
                  <p className={styles.sectionLabel}>Opcje rozszerzające</p>
                  <div className={styles.addonList}>
                    {ADDONS.filter(a => plan.addonsAllowed.includes(a.id)).map(addon => {
                      const isSel = selectedAddons.some(a => a.id === addon.id);
                      const Icon = ADDON_ICON[addon.iconId];
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          className={styles.addonBtn}
                          data-selected={String(isSel)}
                          aria-pressed={isSel}
                          onClick={() => toggleAddon(addon.id)}
                        >
                          <div className={styles.addonLeft}>
                            <div className={styles.checkbox} data-selected={String(isSel)} aria-hidden="true">
                              {isSel && <Check size={9} strokeWidth={3.5} />}
                            </div>
                            <Icon size={14} className={styles.addonIcon} />
                            <div className={styles.addonMeta}>
                              <p className={styles.addonName}>{addon.name}</p>
                              <p className={styles.addonTagline}>{addon.tagline}</p>
                            </div>
                          </div>
                          <CenaNetto kwota={`+${addon.price} zł`} className={styles.addonPrice} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dokumenty */}
              <div>
                <p className={styles.sectionLabel}>Dokumenty</p>
                <button
                  className={styles.fileUploadBtn}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Plus size={15} />
                  Dodaj pliki (PDF, DOC, JPG...)
                </button>
                <input
                  ref={fileInputRef}
                  aria-label="Dołącz plik do rozmowy"
                  type="file"
                  multiple
                  accept={ROZSZERZENIA_PLIKOW_ZGLOSZENIA}
                  style={{ display: "none" }}
                  onChange={e => { if (e.target.files) addFiles(Array.from(e.target.files)); }}
                />
                {files.length > 0 && (
                  <ul className={styles.fileList}>
                    {files.map((f, i) => (
                      <li key={i} className={styles.fileItem}>
                        <FileText size={14} className={styles.fileIcon} />
                        <div className={styles.fileInfo}>
                          <p className={styles.fileName}>{f.name}</p>
                          <p className={styles.fileSize}>{formatBytes(f.size)}</p>
                        </div>
                        <button className={styles.fileRemove} onClick={() => removeFile(i)} aria-label={`Usuń ${f.name}`}>
                          <Trash2 size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

            </div>

            {/* Footer Case */}
            <div className={styles.caseFooter}>
              <div>
                <div className={styles.priceRow}>
                  <span className={styles.priceLabel}>{plan.name}</span>
                  <span>{plan.price} zł netto</span>
                </div>
                {selectedAddons.map(a => (
                  <div key={a.id} className={styles.priceRow}>
                    <span className={styles.priceLabel}>{a.name}</span>
                    <span>+{a.price} zł netto</span>
                  </div>
                ))}
                <div className={styles.priceRow}>
                  <span className={styles.priceLabel}>Razem netto</span>
                  <span>{kwotaZGroszami(vat.nettoGr)}</span>
                </div>
                <div className={styles.priceRow}>
                  <span className={styles.priceLabel}>VAT {STAWKA_VAT_PROC}%</span>
                  <span>{kwotaZGroszami(vat.vatGr)}</span>
                </div>
                <div className={styles.totalRow}>
                  <span className={styles.totalLabel}>Do zapłaty (brutto)</span>
                  <span className={styles.totalAmount}>{kwotaZGroszami(vat.bruttoGr)}</span>
                </div>
              </div>

              <button className={styles.ctaBtn} onClick={handleGoToForm}>
                Złóż sprawę &rarr;
              </button>

              <p className={styles.ctaSecondary}>
                Masz pytania?{" "}
                <button className={styles.ctaLink} onClick={() => setActiveTab("chat")}>
                  Zapytaj Pana Paragrafa
                </button>
              </p>
            </div>
          </>
        )}
      </div>

      {/* ── Bubble (ukrywany przez CSS gdy panel otwarty) ────────── */}
      <div
        ref={bubbleWrapRef}
        className={`${styles.bubbleWrap} ukryj-bez-zgody`}
        data-panel-open={String(isOpen)}
        data-ustepuje={String(ustepuje)}
      >
        {showPeek && !isOpen && (
          <button
            className={styles.peekBubble}
            onClick={openPanel}
            aria-label="Otwórz Pana Paragrafa — masz pytania, chętnie pomogę"
          >
            <span>Masz pytania? Chętnie pomogę</span>
            <X
              size={14}
              className={styles.peekClose}
              onClick={(e) => {
                e.stopPropagation();
                setShowPeek(false);
                // Ręczne zamknięcie = user nie chce dymka do końca sesji
                try { sessionStorage.setItem("chat_peek_dismissed", "1"); } catch {}
              }}
              aria-label="Zamknij dymek"
            />
          </button>
        )}
        <button className={styles.bubbleLabel} onClick={openPanel} aria-hidden="true" tabIndex={-1}>
          💬 Zapytaj Pana Paragrafa
        </button>
        {hasNotification && !isOpen && <span className={styles.bubblePing} />}
        <button
          ref={bubbleBtnRef}
          className={styles.bubbleBtn}
          onClick={openPanel}
          aria-label="Otwórz Pana Paragrafa"
        >
          <MessageCircle size={28} />
        </button>
        {itemCount > 0 && (
          <span className={styles.bubbleBadge}>{itemCount > 9 ? "9+" : itemCount}</span>
        )}
      </div>
    </>
  );
}
